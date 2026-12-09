const request = require('supertest');
const app = require('../app');

describe('Authentication API', () => {
    describe('GET /api/auth/me', () => {
        it('should reject requests without an authentication cookie', async () => {
            const response = await request(app).get('/api/auth/me');

            expect(response.status).toBe(401);

            expect(response.body).toEqual({
                success: false,
                message: 'Not authorized. Please log in.',
            });
        });
    });
});
