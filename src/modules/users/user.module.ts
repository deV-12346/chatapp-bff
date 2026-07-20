import { Module } from "@nestjs/common";
import { UserService } from "./user.service";
import { UserController } from "./user.controller";
import { SequelizeModule } from "@nestjs/sequelize";
import { UserModel } from "./model/user.model";
import { MessageModel } from "../chat/model/message.model";
import { NodeMailerModule } from "../nodemailer/nodemailer.module";
import { CloudinaryModule } from "../cloudinary/cloudinary.module";

@Module({
    imports: [
        SequelizeModule.forFeature([
            UserModel,
            MessageModel
        ]),
        NodeMailerModule,
        CloudinaryModule
    ],
    providers: [UserService],
    controllers: [UserController]
})
export class UserModule {}