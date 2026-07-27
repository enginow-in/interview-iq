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
    // Incremented to invalidate every session token issued so far. Tokens carry
    // the value they were signed with, and isAuth rejects any that no longer
    // match, which is what makes logout and revocation actually end a session.
    tokenVersion:{
        type:Number,
        default:0
    }

}, {timestamps:true})

const User = mongoose.model("User" , userSchema)

export default User