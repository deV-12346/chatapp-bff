import { BadRequestException } from "@nestjs/common";
import { Request } from "express";
import { diskStorage, memoryStorage  } from "multer";
import { extname } from "path";

export const multerConfig = {
    // storage:diskStorage({
    //     destination:(req,file,cb)=>{
    //         cb(null,"./public")
    //     },
    //     filename:(req,file,cb)=>{
    //         const fileName = Date.now() + "-" +extname(file.originalname)
    //         cb(null,fileName)
    //     },
    // }),
    storage:memoryStorage(),
    limits:{fileSize:5*1024*1024},
    fileFilter:(req:Request,file:Express.Multer.File,cb)=>{
        console.log("multer req .......",req)
        console.log("multer file .......",file)
        // if(!file.mimetype.includes("image/")){
        //     return cb( new BadRequestException("Only images are allowed"),false)
        // }
        cb(null,true)
    }
}