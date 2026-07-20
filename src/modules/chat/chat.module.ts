import { Module } from "@nestjs/common";
import { ChatGateway } from "./chat.gateway";
import { SequelizeModule } from "@nestjs/sequelize";
import { ConverstionModel } from "./model/converstion.model";
import { MessageModel } from "./model/message.model";
import { SeenByModel } from "./model/seen_by.model";
import { ConversationParticipantModel } from "./model/conversation_participant.model";
import { ConvoGroupModel } from "./model/group.model";
import { ChatService } from "./chat.service";
import { UserModel } from "../users/model/user.model";
import { MediaModel } from "./model/media.model";
import { ChatController } from "./chat.controller";
import { NotificationModel } from "../notification/model/notification.model";
import { NotificationModule } from "../notification/notification.module";

@Module({
    imports:[
        SequelizeModule.forFeature([
            UserModel,
            ConverstionModel,
            ConversationParticipantModel,
            ConvoGroupModel,
            MessageModel,
            SeenByModel,
            MediaModel,
            NotificationModel
        ]),
        NotificationModule
    ],
    controllers:[ChatController],
    providers:[ChatGateway,ChatService]
})
export class ChatModule{}