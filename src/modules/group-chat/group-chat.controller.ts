import { Body, Controller, Get, Post, Req, UploadedFile, UseFilters, UseGuards, UseInterceptors } from "@nestjs/common";
import { GroupService } from "./group-chat.service";
import { AuthGuard } from "@nestjs/passport";
import { CreateGroup } from "./dto/createGroup.dto";
import type { Request } from "express";
import { FileInterceptor, MulterModule } from "@nestjs/platform-express";
import { multerConfig } from "src/config/multer.config";
import { GroupChatExceptionFilter } from "./filters/groupchat.filter";
@UseFilters(GroupChatExceptionFilter)
@Controller("group")
export class GroupChatController {
    constructor(
        private readonly groupChatService: GroupService
    ){}
    
    //get all group of particular user
    @Get("/all")
    @UseGuards(AuthGuard("jwt"))
    getAllGroups(@Req() req:Request){
        const {u_id} = req?.user
       return this.groupChatService.getAllGroup(u_id)
    }

    //create a new group 
    @Post('create-group')
    @UseGuards(AuthGuard('jwt'))
    @UseInterceptors(FileInterceptor('image',multerConfig))
    createNewGroup(
        @Body() body:CreateGroup,
        @Req() req:Request,
        @UploadedFile() file:Express.Multer.File
    ){
       const admin_id = req?.user?.u_id
       return this.groupChatService.createGroup(body,file,admin_id)
    }
}