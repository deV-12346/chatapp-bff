import { Module } from "@nestjs/common";
import { NotificationService } from "./notification.service";
import { SequelizeModule } from "@nestjs/sequelize";
import { NotificationModel } from "./model/notification.model";
import { NotificationGateway } from "./notification.gateway";

@Module({
    imports:[SequelizeModule.forFeature([
        NotificationModel
    ])],
    providers:[NotificationGateway,NotificationService],
    exports:[NotificationGateway,NotificationService]
})
export class NotificationModule {}