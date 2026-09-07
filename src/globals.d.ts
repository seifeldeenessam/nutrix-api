declare global {
	namespace Express {
		interface Locals {
			entities: {
				user: string;
				admin?: string;
				customer?: string;
				gym?: string;
				coach?: string;
				store?: string;
			};
		}
	}

	namespace NodeJS {
		interface ProcessEnv {
			NODE_ENV?: 'development' | 'production' | 'staging';
			PORT?: number;
			DATABASE_URL?: string;
			JWT_SECRET?: string;
			TWILIO_ACCOUNT_SID?: string;
			TWILIO_CONTENT_SID?: string;
			TWILIO_AUTH_TOKEN?: string;
			MISTRAL_API_KEY?: string;
			MISTRAL_MODEL?: string;
			USDA_FDC_API_KEY?: string;
		}
	}
}
