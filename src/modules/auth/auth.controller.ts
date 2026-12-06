import { Body, Controller, Get, Post, Req, Res, UseGuards } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/Login.dto";
import type { Request, Response } from "express";
import { AuthGuard } from "@nestjs/passport";
import { GoogleGuard } from "src/guards/google.guard";
import { cookieOptions, frontendUrl } from "src/utils/cookie.options";

@Controller('auth')
export class AuthController {
    constructor(private readonly authService:AuthService){}
    @Post('/login')
    login(@Body() dto:LoginDto,@Res({passthrough: true}) res: Response){
        return this.authService.login(dto,res)
    }

    @UseGuards(AuthGuard('refresh-jwt'))
    @Post('re-generate-token')
    regenerateToken(@Req() req:Request,@Res({passthrough: true}) res:Response){
       const u_id = req.user?.u_id
       const refreshToken = req.cookies.refreshToken
       return this.authService.regenerateRefreshToken(u_id,refreshToken,res)
    }
    
    @Post('/logout')
    logout(@Req() req:Request,@Res({passthrough:true}) res:Response){
        const token = req.cookies.refreshToken
        return this.authService.logout(token,res)
    }

    @Get('/google/auth')
    @UseGuards(GoogleGuard)
    googleAuth() {

    }

    @Get('/google/callback')
    @UseGuards(GoogleGuard)
    googleAuthCallback(@Req() req: Request, @Res() res: Response) {
        const {accessToken,refreshToken,user} = req.user as any
        const options = cookieOptions()
        res.cookie("accessToken",accessToken,options)
        res.cookie('refreshToken',refreshToken,options)
        console.log("login success with google")
        return res.redirect(`${frontendUrl()}/`)
    }
}