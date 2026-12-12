
const request = require('supertest');
const app = require('../app');
const { User, Friends } = require('../models/models');
const { Op } = require('sequelize');

describe('tests of friends', () => {

    let users = [];
    let tokens = [];
    let friendIds = [];

    const testUsers = [
        {
            login: `friends_test_1_${Date.now()}`,
            password: '12345',
            name: 'Friends Test User 1',
            university: 'Test University',
            city: 'Venice',
            age: 24
        },
        {
            login: `friends_test_2_${Date.now()}`,
            password: '12345',
            name: 'Friends Test User 2',
            university: 'Test University',
            city: 'Venice',
            age: 25
        },
        {
            login: `friends_test_3_${Date.now()}`,
            password: '12345',
            name: 'Friends Test User 3',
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

    // Remove test friendship records after each test
    afterEach(async () => {
        if (friendIds.length > 0) {
            await Friends.destroy({
                where: {
                    id: {
                        [Op.in]: friendIds
                    }
                }
            });

            friendIds = [];
        }
    });

    // Remove test users after all tests
    afterAll(async () => {
        if (users.length > 0) {
            await Friends.destroy({
                where: {
                    [Op.or]: [
                        { userId: { [Op.in]: users.map(user => user.id) } },
                        { user2Id: { [Op.in]: users.map(user => user.id) } }
                    ]
                }
            });

            await User.destroy({
                where: {
                    id: {
                        [Op.in]: users.map(user => user.id)
                    }
                }
            });
        }
    });


    // GET /api/friends

    test('get all friends', async () => {

        const firstFriend = await Friends.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const secondFriend = await Friends.create({
            userId: users[2].id,
            user2Id: users[0].id
        });

        friendIds.push(firstFriend.id, secondFriend.id);

        const response = await request(app)
            .get('/api/friends')
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);

        // Friend data
        const returnedIds = response.body.data.map(friend => friend.id);

        expect(returnedIds).toContain(firstFriend.id);
        expect(returnedIds).toContain(secondFriend.id);
        expect(response.body.data).toHaveLength(2);

        // Security
        response.body.data.forEach(friend => {
            expect(friend.user).not.toHaveProperty('password');
            expect(friend.user2).not.toHaveProperty('password');
        });
    });


    test('get empty friends list', async () => {

        const response = await request(app)
            .get('/api/friends')
            .set('Authorization', `Bearer ${tokens[2]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Friend data
        expect(response.body.data).toEqual([]);
    });


    test('not get friends without token', async () => {

        const response = await request(app)
            .get('/api/friends');

        // HTTP response
        expect(response.status).toBe(401);
    });


    // DELETE /api/friends/:id

    test('delete friend as the first user', async () => {

        const friend = await Friends.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        friendIds.push(friend.id);

        const response = await request(app)
            .delete(`/api/friends/${friend.id}`)
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data', 1);

        // Business logic
        const deletedFriend = await Friends.findByPk(friend.id);

        expect(deletedFriend).toBeNull();
    });


    test('delete friend as the second user', async () => {

        const friend = await Friends.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        friendIds.push(friend.id);

        const response = await request(app)
            .delete(`/api/friends/${friend.id}`)
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data', 1);

        // Business logic
        const deletedFriend = await Friends.findByPk(friend.id);

        expect(deletedFriend).toBeNull();
    });


    test('not delete another users friendship', async () => {

        const friend = await Friends.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        friendIds.push(friend.id);

        const response = await request(app)
            .delete(`/api/friends/${friend.id}`)
            .set('Authorization', `Bearer ${tokens[2]}`);

        // HTTP response
        expect(response.status).toBe(400);

        // Business logic
        const existingFriend = await Friends.findByPk(friend.id);

        expect(existingFriend).not.toBeNull();
    });


    test('not delete a non-existing friendship', async () => {

        const response = await request(app)
            .delete('/api/friends/999999')
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(400);
    });


    test('not delete friend without token', async () => {

        const friend = await Friends.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        friendIds.push(friend.id);

        const response = await request(app)
            .delete(`/api/friends/${friend.id}`);

        // HTTP response
        expect(response.status).toBe(401);

        // Business logic
        const existingFriend = await Friends.findByPk(friend.id);

        expect(existingFriend).not.toBeNull();
    });

});
