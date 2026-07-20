import { Module } from "@nestjs/common";
import { SequelizeModule } from "@nestjs/sequelize";
import { UserModel } from "../users/model/user.model";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from '@nestjs/passport';
import { Jwtstrategy } from "../../strategies/jwt.strategy";
import { RefreshJwtstrategy } from "../../strategies/refreshjwt.strategy";
import { ConfigModule } from "@nestjs/config";
import googleOauthConfig from "./config/google.oauth.config";
import { GoogleStrategy } from "src/strategies/google-oauth.strategies";
import { NodeMailerModule } from "../nodemailer/nodemailer.module";
@Module({
    imports:[
        SequelizeModule.forFeature([UserModel]),
        PassportModule,
        JwtModule.register({}),
        NodeMailerModule,
        ConfigModule.forFeature(googleOauthConfig)],
    controllers:[AuthController],
    providers:[ 
        AuthService,
        Jwtstrategy,
        RefreshJwtstrategy,
        GoogleStrategy
    ]

})
export class AuthModule {}