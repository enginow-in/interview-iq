import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    email:{
        type:String,
        unique:true,
        required:true
    },
    credits:{
        type:Number,
        default:100
    },

    // Idempotency: store generation keys already charged for interview question generation.
    // Prevents double-charging on retries/double-click.
    chargedGenerationKeys:{
      type:[String],
      default:[]
    }

}, {timestamps:true})

const User = mongoose.model("User" , userSchema)

export default User