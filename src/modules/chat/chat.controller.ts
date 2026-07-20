import { Controller, Post, Req, UploadedFile, UploadedFiles, UseGuards, UseInterceptors } from "@nestjs/common";
import { ChatService } from "./chat.service";
import { AuthGuard } from "@nestjs/passport";
import { FilesInterceptor } from "@nestjs/platform-express";
import { multerConfig } from "src/config/multer.config";
import type{ Request } from "express";
@Controller('user')
export class ChatController {
    constructor(
        private readonly chatService:ChatService
    ){}
    @Post('/upload-media')
    @UseGuards(AuthGuard('jwt'))
    @UseInterceptors(FilesInterceptor('media',10,multerConfig))
    handleMedia(
    @Req() req:Request,
    @UploadedFiles() files:Express.Multer.File[]
    ){
    return this.chatService.uploadMedia(req.user.u_id,files)
    }
}