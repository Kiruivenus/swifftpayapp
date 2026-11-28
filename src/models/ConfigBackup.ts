import mongoose, { Schema, Document } from 'mongoose';

export interface IConfigBackup extends Document {
    filename: string;
    sizeBytes: number;
    generatedBy: string;
    status: 'COMPLETED' | 'FAILED';
    settingsSnapshot: Record<string, any>;
    securityPolicySnapshot: Record<string, any>;
    createdAt: Date;
}

const ConfigBackupSchema = new Schema<IConfigBackup>(
    {
        filename: { type: String, required: true, unique: true, index: true },
        sizeBytes: { type: Number, required: true, default: 0 },
        generatedBy: { type: String, default: 'System' },
        status: { type: String, enum: ['COMPLETED', 'FAILED'], default: 'COMPLETED' },
        settingsSnapshot: { type: Schema.Types.Mixed, required: true },
        securityPolicySnapshot: { type: Schema.Types.Mixed, required: true }
    },
    { timestamps: true }
);

export default mongoose.models.ConfigBackup || mongoose.model<IConfigBackup>('ConfigBackup', ConfigBackupSchema);
