import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { InjectModel } from "@nestjs/sequelize";
import { signin_types, UserModel } from "../users/model/user.model";
import { JwtService } from "@nestjs/jwt";
import { LoginDto } from "./dto/Login.dto";
import bcrypt from "bcrypt"
import { CookieOptions, Response } from "express";
import { ConfigService } from "@nestjs/config";
import { GoogleLoginDto } from "./dto/google-login-user.dto";
import { NodeMailerService } from "../nodemailer/nodemodule.service";
import { cookieOptions } from "src/utils/cookie.options";
@Injectable()
export class AuthService {
    constructor(
    @InjectModel(UserModel)  private readonly userModel: typeof UserModel ,
    private readonly jwtService : JwtService,
    private readonly configService: ConfigService,
    private readonly nodemailerService:NodeMailerService
    ){}
    async gernerateAccessToken(user){
          const payload = {
            u_id:user.u_id,
            username:user.username,
            email:user.email
          }
          return this.jwtService.signAsync(
            payload,
            { 
                secret:this.configService.get<string>('ACCESS_TOKEN_KEY') as string,
                expiresIn:this.configService.get<string>('ACCESS_TOKEN_EXPIRES_IN')  as any
            })
    }
    async generaterefreshToken(user){
            const payload = {
            u_id:user.u_id,
            username:user.username,
          }
          return this.jwtService.signAsync(
            payload,
            { 
                secret:this.configService.get<string>('REFRESH_TOKEN_KEY') as string,
                expiresIn:this.configService.get<string>('REFRESH_TOKEN_EXPIRES_IN') as any
            })
    }
    async login(dto : LoginDto, res :Response){
       try {
        const {email,password} = dto
        const user = await this.userModel.findOne({
            where:{email}
        })
        if(!user){
            throw new NotFoundException('User not found')
        }
        if(!user.dataValues.password){
            throw new BadRequestException('This account uses Google login. Please sign in with Google.')
        }
        const isPasswordCorrect = await bcrypt.compare(password,user.dataValues.password)
        if(!isPasswordCorrect){
            throw new BadRequestException('Invalid Password')
        }
        const accessToken = await this.gernerateAccessToken(user.dataValues)
        const refreshToken =  await this.generaterefreshToken(user.dataValues)
        if(!accessToken || !refreshToken){
            throw new BadRequestException('Something went wrong while generating tokens')
        }
        const options = cookieOptions()
        await user.update({
            refreshToken
        })
        res.cookie('accessToken',accessToken,options)
        res.cookie('refreshToken',refreshToken,options)
        // TEMP: email disabled (Render free plan blocks SMTP). Re-enable with an HTTP email API.
        // await  this.nodemailerService.WelcomeMsg(email,user.dataValues.username)
        return {
            success:true,
            // message:"Login Success",
            user:{
                u_id:user.dataValues.u_id,
                username:user.dataValues.username,
                email:user.dataValues.email
            }
        }
       } catch (error) {
        console.log(error)
        throw error
       }
    }
    async regenerateRefreshToken(u_id:number,user_refreshToken:string,res:Response){
        try {
            const user = await this.userModel.findOne({
                where:{u_id},
                raw:true
            })
            if(!user){
                throw new NotFoundException('User not found')
            }
            if(user_refreshToken !== user.refreshToken){
                throw new UnauthorizedException('Unauthorized request')
            }
            const accessToken = await this.gernerateAccessToken(user)
            const refreshToken = await this.generaterefreshToken(user)
            if(!accessToken || !refreshToken){
            throw new BadRequestException('Something went wrong while generating tokens')
            }
            const options = cookieOptions()
            await user.update({
            refreshToken
             })
             res.cookie('accessToken',accessToken,options)
             res.cookie('refreshToken',refreshToken,options)
            return {
            success:true,
            message:"Token Regenerate Success"
            }
        } catch (error) {
            console.log(error)
            throw error
        }
    }
    async decodeRefrehToken(refreshToken:string){
       const payload = refreshToken ? this.jwtService.decode(refreshToken) : null
       return payload?.u_id ?? null
    }
    async logout(refreshToken:string,res:Response){
        try {
            const u_id = await this.decodeRefrehToken(refreshToken)
            if(u_id){
                const user = await this.userModel.findOne({
                    where:{u_id}
                })
                if(user){
                    await user.update({
                        refreshToken:null
                    })
                }
            }
            const options = cookieOptions()
            res.clearCookie('accessToken',options)
            res.clearCookie('refreshToken',options)
            return {
                success:true,
                message:"Logout success"
            }
        } catch (error) {
            console.log(error)
            throw error
        }
    }
    async validateGoogleLogin(googleLoginUser:GoogleLoginDto){
      const {email,profile_picture,verified,username} = googleLoginUser
      let existingUser = await this.userModel.findOne({
        where:{
        email:email,
        provider:signin_types.google
       }
      })
      console.log("user after query  .......",existingUser)
      if(existingUser){
        await existingUser?.update({
            username,
            profile_picture,
        })
      }else {
        existingUser = await this.userModel.create({
            email,
            username,
            profile_picture,
            isVerified:verified,
            provider:signin_types.google,
            password:null,
        })
      }
      const accessToken = await this.gernerateAccessToken(existingUser.dataValues)
      const refreshToken = await this.generaterefreshToken(existingUser.dataValues)
      await existingUser.update({
        refreshToken
      })
      // TEMP: email disabled (Render free plan blocks SMTP). Re-enable with an HTTP email API.
      // await  this.nodemailerService.WelcomeMsg(email,username)
      return {
        accessToken,
        refreshToken,
        user:existingUser
      }
    }
}