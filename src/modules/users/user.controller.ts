import { BadRequestException, Body, Controller, Get, Post, Query, Req, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { CreateUserDto } from "./dto/CreateUser.dto";
import { UserService } from "./user.service";
import { VerifyOtp } from "./dto/VerifyEmail.dto";
import type { Request } from "express";
import { AuthGuard } from "@nestjs/passport";
import { Throttle } from "@nestjs/throttler";
import { FileInterceptor } from "@nestjs/platform-express";
import { multerConfig } from "src/config/multer.config";

@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService){}
    @Throttle({default:{limit:1,ttl:60000}})
    @Post('/register')
    register(@Body() dto:CreateUserDto){
      return this.userService.register(dto)
    }
    @Throttle({default:{limit:1,ttl:60000}})
    @Post('verify-otp')
    VerifyOtp(@Query() dto:VerifyOtp){
        return this.userService.verifyOtp(dto)
    }
    @UseGuards(AuthGuard('jwt'))
    @Get('/my-profile')
    myProfile(@Req() req:Request){
       const {u_id}= req.user
       return this.userService.myProfile(u_id)
    }
    @UseGuards(AuthGuard('jwt'))
    @Get('all')
    AllUsers(@Req() req:Request){
      const {u_id } = req.user
      return this.userService.AllUsers(u_id)
    }


    @Post('/upload-profile-picture')
    @UseGuards(AuthGuard('jwt'))
    @UseInterceptors(FileInterceptor('profilePicture',multerConfig))
    uploadProfile(
    @Req() req:Request,
    @UploadedFile() file:Express.Multer.File
    ){
      console.log("file..",file)
      if(!file){
        throw new BadRequestException('Profile Picture is required')
      }
      const {u_id} = req.user
      return this.userService.uploadProfilePicture(u_id,file)
    }
}