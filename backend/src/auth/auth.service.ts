import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import type { Request, Response } from 'express';
import { UsersService } from '../users/users.service.js';
import { SignupDto } from './dto/auth.dto.js';
import { UserDocument, Role } from '../users/user.schema.js';
import {
  AuthSession,
  AuthSessionDocument,
} from '../settings/schemas/auth-session.schema.js';
import {
  LoginActivity,
  LoginActivityDocument,
  LoginActivityStatus,
} from '../settings/schemas/login-activity.schema.js';
import { parseClientInfo } from '../settings/utils/client-info.util.js';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    @Optional()
    @InjectModel(AuthSession.name)
    private sessionModel?: Model<AuthSessionDocument>,
    @Optional()
    @InjectModel(LoginActivity.name)
    private loginActivityModel?: Model<LoginActivityDocument>,
  ) {}

  async getUserById(id: string) {
    return this.usersService.findById(id);
  }

  async signup(dto: SignupDto): Promise<UserDocument> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already exists');
    }
    const hashedPassword = await bcrypt.hash(dto.password, 10);
    return this.usersService.create({
      ...dto,
      password: hashedPassword,
      role: Role.OWNER, // Always OWNER
      tokenVersion: 0,
    });
  }

  async login(
    email: string,
    pass: string,
    req?: Request,
  ): Promise<UserDocument> {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.isActive || !user.password) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const isMatch = await bcrypt.compare(pass, user.password);
    if (!isMatch) {
      // Fire-and-forget telemetry so auth latency is unaffected
      void this.recordActivity(
        user._id as Types.ObjectId,
        LoginActivityStatus.FAILED,
        req,
      );
      throw new UnauthorizedException('Invalid email or password');
    }
    void this.recordActivity(
      user._id as Types.ObjectId,
      LoginActivityStatus.SUCCESS,
      req,
    );
    return user;
  }

  async recordActivity(
    userId: Types.ObjectId | string,
    status: LoginActivityStatus,
    req?: Request,
  ) {
    if (!this.loginActivityModel) return;
    try {
      const client = parseClientInfo(
        req?.headers?.['user-agent'] as string | undefined,
        (req?.headers?.['x-forwarded-for'] as string | undefined) || req?.ip,
      );
      await this.loginActivityModel.create({
        userId: new Types.ObjectId(userId),
        device: client.device,
        browser: client.browser,
        ip: client.ip,
        location: client.location,
        status,
      });
    } catch {
      // Security telemetry must never block login
    }
  }

  async generateTokenCookie(
    user: UserDocument,
    res: Response,
    req?: Request,
    reuseSessionId?: string,
  ) {
    let sessionId = reuseSessionId;

    if (!sessionId) {
      sessionId = crypto.randomBytes(16).toString('hex');
      if (this.sessionModel) {
        const client = parseClientInfo(
          req?.headers?.['user-agent'] as string | undefined,
          (req?.headers?.['x-forwarded-for'] as string | undefined) ||
            req?.ip,
        );
        // Non-blocking session write so login/signup responds immediately.
        // JwtStrategy only rejects if a session document exists AND isRevoked === true.
        void this.sessionModel
          .create({
            userId: new Types.ObjectId(user._id.toString()),
            sessionId,
            device: client.device,
            deviceType: client.deviceType,
            browser: client.browser,
            ip: client.ip,
            location: client.location,
            lastActiveAt: new Date(),
            isRevoked: false,
          })
          .catch(() => {
            // Do not fail auth flow if session telemetry write fails
          });
      }
    }

    const payload = {
      sub: user._id.toString(),
      role: user.role,
      tv: user.tokenVersion ?? 0,
      sid: sessionId,
    };
    const token = this.jwtService.sign(payload);

    const isProduction =
      process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: isProduction ? 'none' : 'lax',
      secure: isProduction,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    const userJson =
      typeof user.toJSON === 'function'
        ? user.toJSON()
        : typeof (user as any).toObject === 'function'
          ? (user as any).toObject()
          : { ...user };

    delete userJson.password;
    delete userJson.passwordResetTokenHash;
    delete userJson.passwordResetExpires;
    delete userJson.tokenVersion;

    return {
      ...userJson,
      id: user._id.toString(),
      token,
    };
  }

  async changePassword(userId: string, currentPass: string, newPass: string) {
    const user = await this.usersService.findById(userId);
    if (!user || !user.password) {
      throw new UnauthorizedException('User not found');
    }
    const isMatch = await bcrypt.compare(currentPass, user.password);
    if (!isMatch) {
      throw new BadRequestException('Incorrect current password');
    }
    const hashedPassword = await bcrypt.hash(newPass, 10);
    await this.usersService.update(userId, {
      password: hashedPassword,
      tokenVersion: (user.tokenVersion ?? 0) + 1,
    });
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.isActive) {
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 mins

    await this.usersService.update(user._id.toString(), {
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: expires,
    });

    console.log(`http://localhost:3000/reset-password?token=${resetToken}`);
  }

  async resetPassword(token: string, newPass: string) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await this.usersService.findByResetToken(tokenHash);

    if (!user) {
      throw new BadRequestException('Token is invalid or has expired');
    }

    const hashedPassword = await bcrypt.hash(newPass, 10);
    await this.usersService.update(user._id.toString(), {
      password: hashedPassword,
      passwordResetTokenHash: undefined,
      passwordResetExpires: undefined,
      tokenVersion: (user.tokenVersion ?? 0) + 1,
    });
  }
}
