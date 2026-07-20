import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, VerifyCallback } from "passport-google-oauth20";
import { AuthService } from "src/modules/auth/auth.service";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
    constructor(
    private readonly configService: ConfigService,
    private  readonly authService:AuthService
    ) {
        super({
            clientID: configService.get<string>('googleOAuth.clientId') as string,
            clientSecret: configService.get<string>('googleOAuth.clientSecret') as string,
            callbackURL: configService.get<string>('googleOAuth.callbackUrl') as string,
            scope: ['email', 'profile'],
        });
    }
    authorizationParams() {
    return {
    prompt: 'select_account',
    };
    }
    async validate(
        accessToken: string,
        refreshToken: string,
        profile: any,
        done: VerifyCallback,
    ) {
        const userData = {
            email:profile.emails[0].value,
            verified:true,
            username: profile.displayName,
            profile_picture: profile.photos?.[0]?.value,
        }
        const user = await this.authService.validateGoogleLogin(userData)
        done(null, user);
    }
}
