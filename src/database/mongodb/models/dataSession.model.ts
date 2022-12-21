import { Document, model, Schema } from "mongoose";

export interface IDataSessionDoc extends Document {
    sessionId: string;
    userName: string;
    startTime?: Date;
    sessionTime?: string;
    dataUsed?: string;
    calledStation?: string;
    callingStation?: string;
    locationId?: string;
    stopTime?: Date;
    terminateCause?: string;
    planId?: string;
    userPlanId?: number;
    status?: string;
    xiKasuTokens?: number;
    xiKasuTokenBalance?: number;
    category?: string;
    createdOn?: Date;
    modifiedOn?: Date;
    createdBy?: string;
    modifiedBy?: string;
}

const dataSessionSchema = new Schema({
    sessionId: {
        type: String,
        required: true,
    },
    userName: {
        type: String,
        required: true,
    },
    startTime: {
        type: Date,
    },
    sessionTime: {
        type: String,
    },
    dataUsed: {
        type: String,
    },
    calledStation: {
        type: String,
    },
    callingStation: {
        type: String,
    },
    locationId: {
        type: String,
    },
    stopTime: {
        type: Date,
    },
    terminateCause: {
        type: String,
    },
    planId: {
        type: String,
    },
    userPlanId: {
        type: Number,
    },
    status: {
        type: String,
    },
    xiKasuTokens: {
        type: Number,
    },
    xiKasuTokenBalance: {
        type: Number,
    },
    category: {
        type: String,
    },
    createdOn: {
        type: Date,
        default: new Date()
    },
    modifiedOn: {
        type: Date,
    },
    createdBy: {
        type: String,
    },
    modifiedBy: {
        type: String,
    },
}).index({ sessionId: 1 }, { unique: true });

export const DataSessionModel = model<IDataSessionDoc>(
    "DataSession",
    dataSessionSchema,
    "DataSession"
);

export default DataSessionModel;
