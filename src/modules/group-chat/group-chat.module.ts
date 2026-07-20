import { Module } from "@nestjs/common";
import { GroupChatGateway } from "./group-chat.gateway";
import { GroupService } from "./group-chat.service";
import { SequelizeModule } from "@nestjs/sequelize";
import { UserModel } from "../users/model/user.model";
import { ConvoGroupModel } from "../chat/model/group.model";
import { ConversationParticipantModel } from "../chat/model/conversation_participant.model";
import { ConverstionModel } from "../chat/model/converstion.model";
import { GroupChatController } from "./group-chat.controller";
import { MessageModel } from "../chat/model/message.model";
import { SeenByModel } from "../chat/model/seen_by.model";
import { JwtModule } from "@nestjs/jwt";

@Module({
    imports:[
        SequelizeModule.forFeature([
        UserModel,
        ConversationParticipantModel,
        ConverstionModel,
        ConvoGroupModel,
        MessageModel,
        SeenByModel,
        UserModel
        ]),
        JwtModule.register({  
            secret: process.env.ACCESS_TOKEN_KEY,    // for auth 
        })
    ],
    controllers:[GroupChatController],
    providers:[GroupChatGateway,GroupService]
})
export class GroupChatModule{}