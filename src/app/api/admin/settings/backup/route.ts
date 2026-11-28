import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import PlatformSettings from '@/models/PlatformSettings';
import SecurityPolicy from '@/models/SecurityPolicy';
import ConfigBackup from '@/models/ConfigBackup';
import { validateAdmin } from '@/lib/adminAuth';
import { PERMISSIONS } from '@/lib/rbac';

export async function GET(req: NextRequest) {
    const { error } = await validateAdmin(req, PERMISSIONS.PLATFORM_SETTINGS);
    if (error) return error;

    try {
        await dbConnect();
        const records = await ConfigBackup.find({})
            .select('filename sizeBytes generatedBy status createdAt')
            .sort({ createdAt: -1 })
            .limit(30)
            .lean();

        const backups = records.map((b: any) => ({
            id: b._id.toString(),
            filename: b.filename,
            file: b.filename,
            size: `${((b.sizeBytes || 0) / 1024).toFixed(2)} KB`,
            createdAt: b.createdAt,
            time: b.createdAt,
            generatedBy: b.generatedBy || 'System',
            status: b.status || 'COMPLETED'
        }));

        return NextResponse.json({ success: true, backups });
    } catch (err: any) {
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const { error, user: admin } = await validateAdmin(req, PERMISSIONS.PLATFORM_SETTINGS);
    if (error) return error;

    try {
        await dbConnect();
        const [settings, securityPolicy] = await Promise.all([
            (PlatformSettings as any).getSettings(),
            (SecurityPolicy as any).getSettings()
        ]);

        const settingsSnapshot = settings.toObject();
        const securityPolicySnapshot = securityPolicy.toObject();
        const filename = `backup_${Date.now()}.json`;
        const payload = JSON.stringify({ settings: settingsSnapshot, securityPolicy: securityPolicySnapshot });

        await ConfigBackup.create({
            filename,
            sizeBytes: Buffer.byteLength(payload, 'utf8'),
            generatedBy: admin.email || 'Admin',
            status: 'COMPLETED',
            settingsSnapshot,
            securityPolicySnapshot
        });

        return NextResponse.json({
            success: true,
            filename,
            message: `Backup snapshot ${filename} saved to database.`
        });
    } catch (err: any) {
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}

export async function PUT(req: NextRequest) {
    const { error, user: admin } = await validateAdmin(req, PERMISSIONS.PLATFORM_SETTINGS);
    if (error) return error;

    try {
        const body = await req.json();
        const { filename } = body;

        if (!filename) {
            return NextResponse.json({ success: false, message: 'Backup filename is required.' }, { status: 400 });
        }

        await dbConnect();
        const backup = await ConfigBackup.findOne({ filename });
        if (!backup) {
            return NextResponse.json({ success: false, message: 'Backup snapshot not found in database.' }, { status: 404 });
        }

        if (backup.settingsSnapshot) {
            const settings = await (PlatformSettings as any).getSettings();
            Object.keys(backup.settingsSnapshot).forEach(key => {
                if (key !== '_id' && key !== '__v' && settings[key] !== undefined) {
                    settings[key] = backup.settingsSnapshot[key];
                }
            });
            settings.updatedBy = admin.id;
            settings.updatedAt = new Date();
            await settings.save();
        }

        if (backup.securityPolicySnapshot) {
            const securityPolicy = await (SecurityPolicy as any).getSettings();
            Object.keys(backup.securityPolicySnapshot).forEach(key => {
                if (key !== '_id' && key !== '__v' && securityPolicy[key] !== undefined) {
                    securityPolicy[key] = backup.securityPolicySnapshot[key];
                }
            });
            securityPolicy.updatedBy = admin.id;
            securityPolicy.updatedAt = new Date();
            await securityPolicy.save();
        }

        return NextResponse.json({ success: true, message: 'Settings restored from database snapshot.' });
    } catch (err: any) {
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
