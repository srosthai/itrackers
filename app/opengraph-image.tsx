import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'I-Tracker: free expense tracker and budget app';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
    const logo = await readFile(join(process.cwd(), 'public/i-tracker.png'), 'base64');

    return new ImageResponse(
        (
            <div
                style={{
                    height: '100%',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'linear-gradient(135deg, #ffffff 0%, #ecfdf5 100%)',
                }}
            >
                {/* eslint-disable-next-line jsx-a11y/alt-text -- rendered to a PNG */}
                <img src={`data:image/png;base64,${logo}`} width={860} height={232} />
                <div style={{ marginTop: 48, fontSize: 44, color: '#0f172a' }}>Free expense tracker and budget app</div>
                <div style={{ marginTop: 16, fontSize: 30, color: '#526077' }}>Income, expenses, receipts and clear charts</div>
            </div>
        ),
        size,
    );
}
