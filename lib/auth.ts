// =====================================================
// AUTH.JS (NextAuth v5) CONFIGURATION
// 
// Features:
// - Google OAuth provider
// - Credentials provider (email/password)
// - Custom Google Sheets adapter for user storage
// =====================================================

import NextAuth, { CredentialsSignin } from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { headers } from 'next/headers';
import { after } from 'next/server';
import bcrypt from 'bcryptjs';
import { getRowsWhere, getRowById, addRow, SHEETS } from './sheets';
import { clearRateLimit, getClientIp, isRateLimited } from './rate-limit';
import { SITE_URL } from './site';
import { getDevice, getVisitorLocation, sendLoginAlert } from './telegram';
import { generateId } from './utils';

// Google sign-in and sign-out send people to this address. A wrong AUTH_URL in the
// host's settings once sent them to someone else's site, so production always uses ours.
if (process.env.VERCEL_ENV === 'production') process.env.AUTH_URL = SITE_URL;

const LOGIN_WINDOW_SECONDS = 15 * 60;

class TooManyAttempts extends CredentialsSignin {
    code = 'too_many_attempts';
}

// User type for our sheets database
interface SheetUser {
    userId: string;
    email: string;
    name: string;
    imageUrl: string;
    authProvider: 'google' | 'credentials';
    passwordHash: string;
    currency: string;
    timezone: string;
    language: string;
    createdAt: string;
    updatedAt: string;
    [key: string]: unknown;
}

export const { handlers, signIn, signOut, auth } = NextAuth({
    providers: [
        // Google OAuth Provider
        Google({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),

        // Email/Password Provider
        Credentials({
            name: 'credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials, request) {
                const { email: rawEmail, password } = credentials ?? {};
                if (typeof rawEmail !== 'string' || typeof password !== 'string' || !rawEmail || !password) return null;

                // Registration stores emails in lower case
                const email = rawEmail.toLowerCase().trim();

                // Per IP stops one visitor trying many accounts; per email stops many visitors trying one
                if (await isRateLimited('login-ip', getClientIp(request.headers), 50, LOGIN_WINDOW_SECONDS)
                    || await isRateLimited('login-email', email, 10, LOGIN_WINDOW_SECONDS)) {
                    throw new TooManyAttempts();
                }

                try {
                    // Find user in Google Sheets
                    const users = await getRowsWhere<SheetUser>(SHEETS.USERS, { email });
                    const user = users[0];

                    // One answer for every failure, so nobody can probe which emails are registered
                    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) return null;

                    await clearRateLimit('login-email', email);

                    return {
                        id: user.userId,
                        email: user.email,
                        name: user.name,
                        image: user.imageUrl,
                    };
                } catch (error) {
                    console.error('Credentials auth error:', error);
                    throw error;
                }
            },
        }),
    ],

    callbacks: {
        // Handle sign in - create user if doesn't exist (for Google OAuth)
        async signIn({ user, account }) {
            if (account?.provider === 'google') {
                try {
                    // Check if user exists
                    const existingUsers = await getRowsWhere<SheetUser>(SHEETS.USERS, {
                        email: user.email!,
                    });

                    if (existingUsers.length === 0) {
                        // Create new user in Google Sheets
                        const newUser: SheetUser = {
                            userId: generateId('usr'),
                            email: user.email!,
                            name: user.name || '',
                            imageUrl: user.image || '',
                            authProvider: 'google',
                            passwordHash: '', // No password for Google users
                            currency: 'USD',
                            timezone: 'Asia/Phnom_Penh',
                            language: 'en',
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                        };

                        await addRow(SHEETS.USERS, newUser);
                        console.log('Created new Google user:', newUser.userId);
                        user.id = newUser.userId;
                    } else {
                        // User exists, use their ID
                        console.log('Existing user found:', existingUsers[0].userId);
                        user.id = existingUsers[0].userId;
                        // Keep the name and photo the user chose in their profile
                        user.name = existingUsers[0].name || user.name;
                        user.image = existingUsers[0].imageUrl || null;
                    }
                } catch (error) {
                    // Don't sign in with a made-up ID: anything the user saved
                    // would be lost the next time they sign in.
                    console.error('Google sign-in could not reach the users sheet:', error);
                    return '/login?error=Unavailable';
                }
            }
            return true;
        },

        // Add user ID to JWT
        async jwt({ token, user, trigger }) {
            if (user) {
                token.userId = user.id;
                token.name = user.name;
                token.picture = user.image;
            }
            // After a profile edit, reload from the sheet; never trust values sent by the client
            if (trigger === 'update' && token.userId) {
                try {
                    const row = await getRowById<SheetUser>(SHEETS.USERS, 'userId', token.userId as string);
                    if (row) {
                        token.name = row.name;
                        token.picture = row.imageUrl || null;
                    }
                } catch (error) {
                    console.error('Could not refresh session from profile:', error);
                }
            }
            return token;
        },

        // Add user ID to session
        async session({ session, token }) {
            if (token.userId) {
                session.user.id = token.userId as string;
            }
            return session;
        },
    },

    events: {
        // Only runs after a successful login, and is sent after the response so nobody waits for it
        async signIn({ user, account }) {
            const requestHeaders = await headers();
            after(() => sendLoginAlert({
                userId: user.id,
                name: user.name,
                email: user.email,
                provider: account?.provider,
                device: getDevice(requestHeaders.get('user-agent')),
                ip: getClientIp(requestHeaders),
                ...getVisitorLocation(requestHeaders),
            }));
        },
    },

    pages: {
        signIn: '/login',
        error: '/login',
    },

    session: {
        strategy: 'jwt',
    },

    debug: process.env.NODE_ENV === 'development',

    secret: process.env.AUTH_SECRET,
});
