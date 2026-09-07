import { Mistral } from '@mistralai/mistralai';

const apiKey = process.env['MISTRAL_API_KEY'];

if (!apiKey) {
	console.warn('MISTRAL_API_KEY is not set — AI food estimation will fail until it is configured.');
}

export const mistral = new Mistral({ apiKey: apiKey ?? '' });

export const MISTRAL_MODEL = process.env['MISTRAL_MODEL'] ?? 'mistral-small-latest';
