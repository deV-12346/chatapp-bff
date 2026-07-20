import { Injectable } from "@nestjs/common";
import { v2 as cloudinary} from "cloudinary"
import { UploadImage } from "../group-chat/types/uploadImage.types";
import sharp from 'sharp'
@Injectable()
export class CloudinaryService{
    async uploadFile(file: Express.Multer.File,folderName:string):Promise<UploadImage>{
      let buffer =  file.buffer
      if(file.mimetype.includes('images')){
       buffer =  await sharp(file.buffer)
      .resize(400, 400, { fit: 'cover' })
      .webp({ quality: 80 })
      .toBuffer()
      } 
       return new Promise((resolve,reject)=>{
        cloudinary.uploader.upload_stream({
            resource_type:"auto",
            folder:folderName
            },
            (error,result)=>{
             console.log("result",result)
             if(error || !result) reject(error)
              console.log(result)
             resolve({ 
                type:result?.resource_type,
                secure_url: result?.secure_url,
                public_id: result?.public_id
             })
            }).end(buffer) 
       })
    }
    async deleteFile(file:string):Promise<void>{
        try {
           if(!file) return
           const matches = file.match(/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z]+$/)
           const public_id = matches?.[1]
           if(!public_id) return
           const res = await cloudinary.uploader.destroy(public_id)
           return res
        } catch (error) {
          console.log("error",error)
        }
    }
}