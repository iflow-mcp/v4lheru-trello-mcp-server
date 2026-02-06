/**
 * Credentials Module
 *
 * Secure credential storage using the OS native credential manager.
 * - Windows: Credential Manager
 * - macOS: Keychain
 * - Linux: libsecret (GNOME Keyring)
 *
 * FALLBACK: Supports environment variables for testing purposes.
 */

let keytar: any = null;
try {
    keytar = require('keytar');
} catch (error) {
    console.warn('Keytar not available, using environment variables only');
}

const SERVICE_NAME = 'trello-mcp-server';

export interface TrelloCredentials {
    apiKey: string;
    token: string;
}

/**
 * Get Trello credentials from the OS credential store or environment variables.
 */
export async function getCredentials(): Promise<TrelloCredentials> {
    // Try OS credential store first if keytar is available
    if (keytar) {
        try {
            const apiKey = await keytar.getPassword(SERVICE_NAME, 'api_key');
            const token = await keytar.getPassword(SERVICE_NAME, 'token');

            if (apiKey && token) {
                return { apiKey, token };
            }
        } catch (error) {
            console.warn('Could not access OS keychain, using environment variables');
        }
    }

    // Fall back to environment variables for testing
    const apiKey = process.env.TRELLO_API_KEY;
    const token = process.env.TRELLO_TOKEN;

    if (!apiKey || !token) {
        const missing: string[] = [];
        if (!apiKey) missing.push('TRELLO_API_KEY');
        if (!token) missing.push('TRELLO_TOKEN');

        throw new Error(
            `Trello credentials not found (missing: ${missing.join(', ')}).\n\n` +
            `Set environment variables TRELLO_API_KEY and TRELLO_TOKEN, or\n` +
            `run 'npm run setup-credentials' to securely store credentials.\n\n` +
            `To get your credentials:\n` +
            `  1. Go to https://trello.com/app-key to get your API key\n` +
            `  2. Click "Generate a Token" on that page to get your token`
        );
    }

    return { apiKey, token };
}

/**
 * Store Trello credentials in the OS credential store.
 */
export async function setCredentials(apiKey: string, token: string): Promise<void> {
    if (keytar) {
        try {
            await keytar.setPassword(SERVICE_NAME, 'api_key', apiKey);
            await keytar.setPassword(SERVICE_NAME, 'token', token);
        } catch (error) {
            console.warn('Could not store credentials in OS keychain:', error);
        }
    } else {
        console.warn('Keytar not available, cannot store credentials in OS keychain');
    }
}

/**
 * Delete Trello credentials from the OS credential store.
 */
export async function deleteCredentials(): Promise<void> {
    if (keytar) {
        try {
            await keytar.deletePassword(SERVICE_NAME, 'api_key');
            await keytar.deletePassword(SERVICE_NAME, 'token');
        } catch (error) {
            console.warn('Could not delete credentials from OS keychain:', error);
        }
    } else {
        console.warn('Keytar not available, cannot delete credentials from OS keychain');
    }
}

/**
 * Check if credentials exist in the OS credential store or environment variables.
 */
export async function hasCredentials(): Promise<boolean> {
    // Try OS credential store first if keytar is available
    if (keytar) {
        try {
            const apiKey = await keytar.getPassword(SERVICE_NAME, 'api_key');
            const token = await keytar.getPassword(SERVICE_NAME, 'token');

            if (apiKey && token) {
                return true;
            }
        } catch (error) {
            // Fall back to environment variables
        }
    }

    // Check environment variables
    return !!(process.env.TRELLO_API_KEY && process.env.TRELLO_TOKEN);
}