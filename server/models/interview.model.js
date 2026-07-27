import mongoose from "mongoose";

// Note on deployment: Mongoose builds these indexes on connect (autoIndex is on
// by default). That is convenient in development, but against a large live
// collection the build should be run as a migration instead -- set
// autoIndex: false in the production connection options and create the indexes
// out of band.

const questionsSchema = new mongoose.Schema({
     question: String,
  difficulty: String,
  timeLimit: Number,
  answer: String,
  feedback: String,
  score: { type: Number, default: 0 },
  confidence: { type: Number, default: 0 },
communication: { type: Number, default: 0 },
correctness: { type: Number, default: 0 },
})


const interviewSchema = new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    role:{
        type:String,
        required:true
    },
    experience:{
        type:String,
        required:true
    },
    mode:{
        type:String,
        enum:["HR" ,"Technical"],
        required:true
    },
    resumeText:{
     type:String
    },
    questions:[questionsSchema],

    finalScore: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["Incompleted", "completed"],
      default: "Incompleted",
    }
},{timestamps:true})

// getMyInterviews filters on userId and sorts on createdAt. As a compound index
// in that order it serves both in a single IXSCAN: the equality field first
// narrows to the user's documents, and the sort field second supplies the
// ordering, so there is no blocking in-memory sort. Without it the query is a
// COLLSCAN whose cost grows with total platform usage rather than with the
// requesting user's data.
//
// A separate { userId, status } index was measured and deliberately left out:
// this index's userId prefix already resolves those lookups to the same
// IXSCAN, and a user has few enough interviews that filtering status during
// the fetch costs nothing. A redundant index would only add write and storage
// overhead.
interviewSchema.index({ userId: 1, createdAt: -1 })

const Interview = mongoose.model("Interview" , interviewSchema)


export default Interview