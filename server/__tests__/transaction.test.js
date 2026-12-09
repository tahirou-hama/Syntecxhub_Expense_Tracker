const request = require('supertest');
const app = require('../app');

describe('Transaction API authorization', () => {
    const protectedEndpoints = [
        { method: 'get', path: '/api/transactions' },
        { method: 'post', path: '/api/transactions' },
        { method: 'get', path: '/api/transactions/export' },
        { method: 'put', path: '/api/transactions/507f1f77bcf86cd799439011' },
        { method: 'delete', path: '/api/transactions/507f1f77bcf86cd799439011' },
    ];

    it.each(protectedEndpoints)(
        'should reject unauthenticated $method requests to $path',
        async ({ method, path }) => {
            const response = await request(app)[method](path);

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe(
                'Not authorized. Please log in.'
            );
        }
    );
});
