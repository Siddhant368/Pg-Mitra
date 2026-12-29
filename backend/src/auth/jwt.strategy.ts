import { Injectable, UnauthorizedException, Optional } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UsersService } from '../users/users.service.js';
import {
  AuthSession,
  AuthSessionDocument,
} from '../settings/schemas/auth-session.schema.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
    @Optional()
    @InjectModel(AuthSession.name)
    private sessionModel?: Model<AuthSessionDocument>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: any) => {
          let data = request?.cookies?.['token'];
          if (!data) {
            data = ExtractJwt.fromAuthHeaderAsBearerToken()(request);
          }
          return data;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or not found');
    }

    const userTokenVersion = user.tokenVersion ?? 0;
    const payloadVersion = payload.tv ?? 0;
    if (payloadVersion !== userTokenVersion) {
      throw new UnauthorizedException('Session has been invalidated. Please sign in again.');
    }

    if (payload.sid && this.sessionModel) {
      const session = await this.sessionModel
        .findOne({ sessionId: payload.sid, userId: user._id })
        .exec();
      if (session && session.isRevoked) {
        throw new UnauthorizedException('This session has been revoked.');
      }
      if (session) {
        // Lightweight non-blocking last-active update
        this.sessionModel
          .updateOne(
            { _id: session._id },
            { $set: { lastActiveAt: new Date() } },
          )
          .catch(() => {});
      }
    }

    return {
      userId: user._id.toString(),
      role: user.role,
      sessionId: payload.sid as string | undefined,
    };
  }
}
