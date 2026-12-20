import mongoose from "mongoose";
import { Application } from "express";
import { DB_URI } from "../config/config.service.js";

const connectDb = async () => {
    try {
        await mongoose.connect(DB_URI);

            
        console.log("Connected to MongoDB");

    }
    catch (error) {
        console.error("Error:", error);
    }
};

export default connectDb;