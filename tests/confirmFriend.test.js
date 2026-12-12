const request = require('supertest');
const app = require('../app');
const { User, Friends, ConfirmFriend } = require('../models/models');
const { Op } = require('sequelize');

describe('tests of confirmFriend', () => {

    let users = [];
    let tokens = [];

    const testUsers = [
        {
            login: `confirm_test_1_${Date.now()}`,
            password: '12345',
            name: 'Confirm Test User 1',
            university: 'Test University',
            city: 'Venice',
            age: 24
        },
        {
            login: `confirm_test_2_${Date.now()}`,
            password: '12345',
            name: 'Confirm Test User 2',
            university: 'Test University',
            city: 'Venice',
            age: 25
        },
        {
            login: `confirm_test_3_${Date.now()}`,
            password: '12345',
            name: 'Confirm Test User 3',
            university: 'Test University',
            city: 'Venice',
            age: 26
        }
    ];

    // Create test users and get authorization tokens
    beforeAll(async () => {

        for (const testUser of testUsers) {

            await request(app)
                .post('/api/user/registration')
                .field('login', testUser.login)
                .field('password', testUser.password)
                .field('name', testUser.name)
                .field('university', testUser.university)
                .field('city', testUser.city)
                .field('age', String(testUser.age))
                .attach('img', 'tests/test.jpg');

            const loginResponse = await request(app)
                .post('/api/user/login')
                .send({
                    login: testUser.login,
                    password: testUser.password
                });

            expect(loginResponse.status).toBe(200);

            tokens.push(loginResponse.body.data.token);
            users.push(loginResponse.body.data.user);
        }
    });


    // Remove test friendship requests and friendships after each test
    afterEach(async () => {

        if (users.length > 0) {

            const userIds = users.map(user => user.id);

            await ConfirmFriend.destroy({
                where: {
                    [Op.or]: [
                        { userId: { [Op.in]: userIds } },
                        { user2Id: { [Op.in]: userIds } }
                    ]
                }
            });

            await Friends.destroy({
                where: {
                    [Op.or]: [
                        { userId: { [Op.in]: userIds } },
                        { user2Id: { [Op.in]: userIds } }
                    ]
                }
            });
        }
    });


    // Remove test users after all tests
    afterAll(async () => {

        if (users.length > 0) {

            const userIds = users.map(user => user.id);

            await ConfirmFriend.destroy({
                where: {
                    [Op.or]: [
                        { userId: { [Op.in]: userIds } },
                        { user2Id: { [Op.in]: userIds } }
                    ]
                }
            });

            await Friends.destroy({
                where: {
                    [Op.or]: [
                        { userId: { [Op.in]: userIds } },
                        { user2Id: { [Op.in]: userIds } }
                    ]
                }
            });

            await User.destroy({
                where: {
                    id: {
                        [Op.in]: userIds
                    }
                }
            });
        }
    });


    // GET /api/confirmFriend

    test('get all incoming friendship requests', async () => {

        const firstRequest = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const secondRequest = await ConfirmFriend.create({
            userId: users[2].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .get('/api/confirmFriend')
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);

        // Request data
        const returnedIds = response.body.data.map(application => application.id);

        expect(returnedIds).toContain(firstRequest.id);
        expect(returnedIds).toContain(secondRequest.id);
        expect(response.body.data).toHaveLength(2);

        // User data
        response.body.data.forEach(application => {
            expect(application.user).toBeDefined();
            expect(application.user2).toBeDefined();

            expect(application.user).not.toHaveProperty('password');
            expect(application.user2).not.toHaveProperty('password');
        });
    });


    test('get empty incoming requests list', async () => {

        const response = await request(app)
            .get('/api/confirmFriend')
            .set('Authorization', `Bearer ${tokens[2]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Request data
        expect(response.body.data).toEqual([]);
    });


    test('not get requests without token', async () => {

        const response = await request(app)
            .get('/api/confirmFriend');

        // HTTP response
        expect(response.status).toBe(401);
    });


    // POST /api/confirmFriend/request_friendship

    test('create a friendship request', async () => {

        const response = await request(app)
            .post('/api/confirmFriend/request_friendship')
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                user2Id: users[1].id
            });

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Request data
        expect(response.body.data).toHaveProperty('id');
        expect(response.body.data).toHaveProperty('userId', users[0].id);
        expect(response.body.data).toHaveProperty('user2Id', users[1].id);

        // User data
        expect(response.body.data.user).toBeDefined();
        expect(response.body.data.user2).toBeDefined();

        expect(response.body.data.user).not.toHaveProperty('password');
        expect(response.body.data.user2).not.toHaveProperty('password');

        // Business logic
        const createdRequest = await ConfirmFriend.findByPk(response.body.data.id);

        expect(createdRequest).not.toBeNull();
    });


    test('not create a duplicate friendship request', async () => {

        await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .post('/api/confirmFriend/request_friendship')
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                user2Id: users[1].id
            });

        // HTTP response
        expect(response.status).toBe(400);
    });


    test('not create a reverse duplicate friendship request', async () => {

        await ConfirmFriend.create({
            userId: users[1].id,
            user2Id: users[0].id
        });

        const response = await request(app)
            .post('/api/confirmFriend/request_friendship')
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                user2Id: users[1].id
            });

        // HTTP response
        expect(response.status).toBe(400);
    });


    test('not create a request if users are already friends', async () => {

        await Friends.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .post('/api/confirmFriend/request_friendship')
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                user2Id: users[1].id
            });

        // HTTP response
        expect(response.status).toBe(400);
    });


    test('not create a request if users are already friends in reverse direction', async () => {

        await Friends.create({
            userId: users[1].id,
            user2Id: users[0].id
        });

        const response = await request(app)
            .post('/api/confirmFriend/request_friendship')
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                user2Id: users[1].id
            });

        // HTTP response
        expect(response.status).toBe(400);
    });


    test('not create a friendship request without token', async () => {

        const response = await request(app)
            .post('/api/confirmFriend/request_friendship')
            .send({
                user2Id: users[1].id
            });

        // HTTP response
        expect(response.status).toBe(401);
    });


    // POST /api/confirmFriend/acceptance/:id

    test('accept a friendship request', async () => {

        const application = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .post(`/api/confirmFriend/acceptance/${application.id}`)
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Friend data
        expect(response.body.data).toHaveProperty('id');
        expect(response.body.data).toHaveProperty('userId', users[0].id);
        expect(response.body.data).toHaveProperty('user2Id', users[1].id);

        // User data
        expect(response.body.data.user).toBeDefined();
        expect(response.body.data.user2).toBeDefined();

        expect(response.body.data.user).not.toHaveProperty('password');
        expect(response.body.data.user2).not.toHaveProperty('password');

        // Business logic: friendship created
        const createdFriend = await Friends.findByPk(response.body.data.id);

        expect(createdFriend).not.toBeNull();

        // Business logic: request deleted
        const deletedRequest = await ConfirmFriend.findByPk(application.id);

        expect(deletedRequest).toBeNull();
    });


    test('not accept a request as an unrelated user', async () => {

        const application = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .post(`/api/confirmFriend/acceptance/${application.id}`)
            .set('Authorization', `Bearer ${tokens[2]}`);

        // HTTP response
        expect(response.status).toBe(400);

        // Business logic
        const existingRequest = await ConfirmFriend.findByPk(application.id);

        expect(existingRequest).not.toBeNull();
    });


    test('not accept a request if users are already friends', async () => {

        const application = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        await Friends.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .post(`/api/confirmFriend/acceptance/${application.id}`)
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(400);

        // Business logic
        const existingRequest = await ConfirmFriend.findByPk(application.id);

        expect(existingRequest).not.toBeNull();
    });


    test('not accept a non-existing request', async () => {

        const response = await request(app)
            .post('/api/confirmFriend/acceptance/999999')
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(400);
    });


    test('not accept a request without token', async () => {

        const application = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .post(`/api/confirmFriend/acceptance/${application.id}`);

        // HTTP response
        expect(response.status).toBe(401);

        // Business logic
        const existingRequest = await ConfirmFriend.findByPk(application.id);

        expect(existingRequest).not.toBeNull();
    });


    // DELETE /api/confirmFriend/acceptance/:id

    test('delete a friendship request as the recipient', async () => {

        const application = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .delete(`/api/confirmFriend/acceptance/${application.id}`)
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data', 1);

        // Business logic
        const deletedRequest = await ConfirmFriend.findByPk(application.id);

        expect(deletedRequest).toBeNull();
    });


    test('not delete a request as the sender', async () => {

        const application = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .delete(`/api/confirmFriend/acceptance/${application.id}`)
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(400);

        // Business logic
        const existingRequest = await ConfirmFriend.findByPk(application.id);

        expect(existingRequest).not.toBeNull();
    });


    test('not delete another users request', async () => {

        const application = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .delete(`/api/confirmFriend/acceptance/${application.id}`)
            .set('Authorization', `Bearer ${tokens[2]}`);

        // HTTP response
        expect(response.status).toBe(400);

        // Business logic
        const existingRequest = await ConfirmFriend.findByPk(application.id);

        expect(existingRequest).not.toBeNull();
    });


    test('not delete a non-existing request', async () => {

        const response = await request(app)
            .delete('/api/confirmFriend/acceptance/999999')
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(400);
    });


    test('not delete a request without token', async () => {

        const application = await ConfirmFriend.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const response = await request(app)
            .delete(`/api/confirmFriend/acceptance/${application.id}`);

        // HTTP response
        expect(response.status).toBe(401);

        // Business logic
        const existingRequest = await ConfirmFriend.findByPk(application.id);

        expect(existingRequest).not.toBeNull();
    });

});