const request = require('supertest');
const app = require('../app');

describe('tests of authentication', () => {

    test('register new user', async () => {
        const testUser = {
            login: 'test_user',
            password: '12345',
            name: 'Test User',
            university: 'Test University',
            city: 'Venice',
            age: 24
        };

        const response = await request(app)
            .post('/api/user/registration')
            .field('login', testUser.login)
            .field('password', testUser.password)
            .field('name', testUser.name)
            .field('university', testUser.university)
            .field('city', testUser.city)
            .field('age', String(testUser.age))
            .attach('img', 'tests/test.jpg');

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // User data
        expect(response.body.data.user).toHaveProperty('id');
        expect(response.body.data.user).toHaveProperty('name', testUser.name);

        // Security
        expect(response.body.data.user).not.toHaveProperty('password');
    });


    test('not register a user with existing login', async () => {

        const testUser = {
            login: 'test_user',
            password: '12345',
            name: 'Test User',
            university: 'Test University',
            city: 'Venice',
            img: 'test.png',
            age: 24
        };

        await request(app)
            .post('/api/user/registration')
            .send(testUser);

        const response = await request(app)
            .post('/api/user/registration')
            .send(testUser);

        // HTTP response
        expect(response.status).toBeGreaterThanOrEqual(400);
        expect(response.status).toBeLessThan(500);
    });


    test('login with correct credentials', async () => {
        const response = await request(app)
            .post('/api/user/login')
            .send({
                login: 'test_user',
                password: '12345'
            });

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body.status).toBe('OK');
        expect(response.body.data).toHaveProperty('token');

        // User data
        expect(response.body.data).toHaveProperty('user');

        // Security
        expect(response.body.data.user).not.toHaveProperty('password');
        expect(response.body.data.user).not.toHaveProperty('login');
    });


    test('login with incorrect password', async () => {
        const response = await request(app)
            .post('/api/user/login')
            .send({
                login: 'test_user',
                password: 'wrong_password'
            });
        
        // HTTP response
        expect(response.status).toBe(500);
        
        // Response structure
        expect(response.body).toHaveProperty('message');
        expect(response.body).not.toHaveProperty('data');
    });


    test('login with incorrect login', async () => {
        const response = await request(app)
            .post('/api/user/login')
            .send({
                login: 'unknown_user',
                password: '12345'
            });
        
        // HTTP response
        expect(response.status).toBe(500);

        // Response structure
        expect(response.body).toHaveProperty('message');
        expect(response.body).not.toHaveProperty('data');
    });


    test('check authenticated user', async () => {
    const loginResponse = await request(app)
        .post('/api/user/login')
        .send({
            login: 'test_user',
            password: '12345'
        });

        const token = loginResponse.body.data.token;

        const response = await request(app)
            .get('/api/user/auth')
            .set('Authorization', `Bearer ${token}`);

        // HTTP response
        expect(response.status).toBe(200);
        expect(response.body.status).toBe('OK');

        // Response structure
        expect(response.body.data).toHaveProperty('token');
        expect(response.body.data).toHaveProperty('user');

        // User data
        expect(response.body.data.user).toHaveProperty('id');
        expect(response.body.data.user).toHaveProperty('name', 'Test User');
    });

    test('check user without token', async () => {
        const response = await request(app)
            .get('/api/user/auth');

        expect(response.status).toBe(401);
    });

    test('check user with invalid token', async () => {
        const response = await request(app)
            .get('/api/user/auth')
            .set('Authorization', 'Bearer invalid_token');

        expect(response.status).toBe(401);
    });

    const { User } = require('../models/models');

    afterAll(async () => {
        await User.destroy({
            where: {
                login: 'test_user'
            }
        });
    });

    const sequelize = require('../db');

    afterAll(async () => {
        await sequelize.close();
    });
});