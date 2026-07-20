import { Module } from "@nestjs/common";
import { NodeMailerProvider } from "./nodemailer.provider";
import { NodeMailerService } from "./nodemodule.service";

@Module({
    providers:[NodeMailerProvider,NodeMailerService],
    exports:[NodeMailerService]
})
export class NodeMailerModule{}