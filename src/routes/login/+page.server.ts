import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { auth } from '#lib/server/auth.ts';
import { field } from '#lib/server/guard.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	const code = url.searchParams.get('code') ?? '';
	if (locals.user) redirect(303, code ? `/setup?code=${encodeURIComponent(code)}` : '/');
	return { code };
};

async function authenticate(request: Request, url: URL, signUp: boolean) {
	const data = await request.formData();
	const email = field(data, 'email');
	// Passwords are passed through untouched: no trimming or truncating.
	const rawPassword = data.get('password');
	const password = typeof rawPassword === 'string' ? rawPassword : '';
	const name = field(data, 'name', 40);
	const code = field(data, 'code', 8);

	if (signUp && !name) return fail(400, { message: 'Enter your name first.', email, name });

	try {
		if (signUp) await auth.api.signUpEmail({ body: { email, password, name } });
		else await auth.api.signInEmail({ body: { email, password } });
	} catch (error) {
		if (!(error instanceof APIError)) console.error(url.pathname, error);
		const message = error instanceof APIError ? error.message : 'Something went wrong.';
		return fail(400, { message, email, name });
	}

	redirect(303, code ? `/setup?code=${encodeURIComponent(code)}` : '/');
}

export const actions: Actions = {
	signIn: ({ request, url }) => authenticate(request, url, false),
	signUp: ({ request, url }) => authenticate(request, url, true)
};
