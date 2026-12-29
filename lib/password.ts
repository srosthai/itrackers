export const MIN_PASSWORD_LENGTH = 8;
// bcrypt ignores everything after 72 bytes
const MAX_PASSWORD_BYTES = 72;

export function getPasswordError(password: unknown): string | null {
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
        return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
    }
    if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return 'Password is too long';
    return null;
}
