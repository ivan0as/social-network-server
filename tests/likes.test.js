const request = require('supertest');
const app = require('../app');
const { User, Post, Likes } = require('../models/models');

describe('tests of likes', () => {

    let users = [];
    let tokens = [];
    let post;

    const testUsers = [
        {
            login: `likes_test_1_${Date.now()}`,
            password: '12345',
            name: 'Likes Test User 1',
            university: 'Test University',
            city: 'Venice',
            age: 24
        },
        {
            login: `likes_test_2_${Date.now()}`,
            password: '12345',
            name: 'Likes Test User 2',
            university: 'Test University',
            city: 'Venice',
            age: 25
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

        // Create test post
        post = await Post.create({
            text: 'Likes test post',
            userId: users[0].id
        });
    });

    // Remove test likes after each test
    afterEach(async () => {

        if (post) {
            await Likes.destroy({
                where: {
                    postId: post.id
                }
            });
        }
    });

    // Remove test data after all tests
    afterAll(async () => {

        if (post) {
            await Likes.destroy({
                where: {
                    postId: post.id
                }
            });

            await Post.destroy({
                where: {
                    id: post.id
                }
            });
        }

        if (users.length > 0) {
            await Likes.destroy({
                where: {
                    userId: users.map(user => user.id)
                }
            });

            await User.destroy({
                where: {
                    id: users.map(user => user.id)
                }
            });
        }
    });


    // POST /api/likes/:postId

    test('create like', async () => {

        const response = await request(app)
            .post(`/api/likes/${post.id}`)
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Like data
        expect(response.body.data).toHaveProperty('id');
        expect(response.body.data).toHaveProperty('userId', users[0].id);
        expect(response.body.data).toHaveProperty('postId', post.id);

        // Business logic
        const createdLike = await Likes.findOne({
            where: {
                userId: users[0].id,
                postId: post.id
            }
        });

        expect(createdLike).not.toBeNull();
    });


    test('not create duplicate like', async () => {

        await Likes.create({
            userId: users[0].id,
            postId: post.id
        });

        const response = await request(app)
            .post(`/api/likes/${post.id}`)
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(400);

        // Business logic
        const likesCount = await Likes.count({
            where: {
                userId: users[0].id,
                postId: post.id
            }
        });

        expect(likesCount).toBe(1);
    });


    // GET /api/likes/:postId

    test('get likes and check current user like', async () => {

        const firstLike = await Likes.create({
            userId: users[0].id,
            postId: post.id
        });

        const secondLike = await Likes.create({
            userId: users[1].id,
            postId: post.id
        });

        const response = await request(app)
            .get(`/api/likes/${post.id}`)
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Likes data
        expect(response.body.data.count).toBe(2);
        expect(response.body.data.rows).toHaveLength(2);

        const returnedIds = response.body.data.rows.map(like => like.id);

        expect(returnedIds).toContain(firstLike.id);
        expect(returnedIds).toContain(secondLike.id);

        // Business logic
        expect(response.body.data.likeCheck).toBe(true);
    });


    test('get likes when current user has not liked the post', async () => {

        await Likes.create({
            userId: users[0].id,
            postId: post.id
        });

        const response = await request(app)
            .get(`/api/likes/${post.id}`)
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Likes data
        expect(response.body.data.count).toBe(1);

        // Business logic
        expect(response.body.data.likeCheck).toBe(false);
    });


    // DELETE /api/likes/:postId

    test('delete like', async () => {

        const like = await Likes.create({
            userId: users[0].id,
            postId: post.id
        });

        const response = await request(app)
            .delete(`/api/likes/${post.id}`)
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data', 1);

        // Business logic
        const deletedLike = await Likes.findByPk(like.id);

        expect(deletedLike).toBeNull();
    });


    test('not delete a non-existing like', async () => {

        const response = await request(app)
            .delete(`/api/likes/${post.id}`)
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(400);
    });


    // Security

    test('not create like without token', async () => {

        const response = await request(app)
            .post(`/api/likes/${post.id}`);

        // HTTP response
        expect(response.status).toBe(401);
    });


    test('not get likes without token', async () => {

        const response = await request(app)
            .get(`/api/likes/${post.id}`);

        // HTTP response
        expect(response.status).toBe(401);
    });


    test('not delete like without token', async () => {

        await Likes.create({
            userId: users[0].id,
            postId: post.id
        });

        const response = await request(app)
            .delete(`/api/likes/${post.id}`);

        // HTTP response
        expect(response.status).toBe(401);

        // Business logic
        const existingLike = await Likes.findOne({
            where: {
                userId: users[0].id,
                postId: post.id
            }
        });

        expect(existingLike).not.toBeNull();
    });

});