const request = require('supertest');
const app = require('../app');
const { User, Post, Friends, Likes } = require('../models/models');

describe('tests of posts', () => {

    let users = [];
    let tokens = [];
    let postIds = [];
    let friendIds = [];

    const testUsers = [
        {
            login: `posts_test_1_${Date.now()}`,
            password: '12345',
            name: 'Posts Test User 1',
            university: 'Test University',
            city: 'Venice',
            age: 24
        },
        {
            login: `posts_test_2_${Date.now()}`,
            password: '12345',
            name: 'Posts Test User 2',
            university: 'Test University',
            city: 'Venice',
            age: 25
        },
        {
            login: `posts_test_3_${Date.now()}`,
            password: '12345',
            name: 'Posts Test User 3',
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

    // Remove test posts and friendships after each test
    afterEach(async () => {

        if (postIds.length > 0) {

            await Likes.destroy({
                where: {
                    postId: postIds
                }
            });

            await Post.destroy({
                where: {
                    id: postIds
                }
            });

            postIds = [];
        }

        if (friendIds.length > 0) {

            await Friends.destroy({
                where: {
                    id: friendIds
                }
            });

            friendIds = [];
        }
    });

    // Remove test data after all tests
    afterAll(async () => {

        if (users.length > 0) {

            const userIds = users.map(user => user.id);

            // Remove likes from test users' posts
            const userPosts = await Post.findAll({
                where: {
                    userId: userIds
                },
                attributes: ['id']
            });

            const userPostIds = userPosts.map(post => post.id);

            if (userPostIds.length > 0) {
                await Likes.destroy({
                    where: {
                        postId: userPostIds
                    }
                });
            }

            // Remove likes created by test users
            await Likes.destroy({
                where: {
                    userId: userIds
                }
            });

            // Remove posts
            await Post.destroy({
                where: {
                    userId: userIds
                }
            });

            // Remove friendships
            await Friends.destroy({
                where: {
                    userId: userIds
                }
            });

            await Friends.destroy({
                where: {
                    user2Id: userIds
                }
            });

            // Remove users
            await User.destroy({
                where: {
                    id: userIds
                }
            });
        }
    });


    // POST /api/posts

    test('create post', async () => {

        const response = await request(app)
            .post('/api/post')
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                text: 'Test post content'
            });

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data).toHaveLength(1);

        // Post data
        const createdPost = response.body.data[0];

        expect(createdPost).toHaveProperty('id');
        expect(createdPost).toHaveProperty('text', 'Test post content');
        expect(createdPost).toHaveProperty('userId', users[0].id);

        // Included data
        expect(createdPost).toHaveProperty('user');
        expect(createdPost).toHaveProperty('likes');

        // Business logic
        const savedPost = await Post.findByPk(createdPost.id);

        expect(savedPost).not.toBeNull();
        expect(savedPost.text).toBe('Test post content');

        postIds.push(createdPost.id);
    });


    test('not create post without token', async () => {

        const response = await request(app)
            .post('/api/post')
            .send({
                text: 'Unauthorized post'
            });

        // HTTP response
        expect(response.status).toBe(401);

        // Business logic
        const existingPost = await Post.findOne({
            where: {
                text: 'Unauthorized post'
            }
        });

        expect(existingPost).toBeNull();
    });


    // GET /api/posts/:id

    test('get posts of a specific user', async () => {

        const firstPost = await Post.create({
            text: 'First test post',
            userId: users[0].id
        });

        const secondPost = await Post.create({
            text: 'Second test post',
            userId: users[0].id
        });

        postIds.push(firstPost.id, secondPost.id);

        const response = await request(app)
            .get(`/api/post/${users[0].id}`)
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Posts data
        expect(response.body.data.count).toBe(2);
        expect(response.body.data.rows).toHaveLength(2);

        const returnedIds = response.body.data.rows.map(post => post.id);

        expect(returnedIds).toContain(firstPost.id);
        expect(returnedIds).toContain(secondPost.id);

        // Business logic
        response.body.data.rows.forEach(post => {
            expect(post.userId).toBe(users[0].id);
            expect(post).toHaveProperty('user');
            expect(post).toHaveProperty('likes');
        });
    });


    test('get posts with limit', async () => {

        const firstPost = await Post.create({
            text: 'First limited post',
            userId: users[0].id
        });

        const secondPost = await Post.create({
            text: 'Second limited post',
            userId: users[0].id
        });

        postIds.push(firstPost.id, secondPost.id);

        const response = await request(app)
            .get(`/api/post/${users[0].id}?limit=1`)
            .set('Authorization', `Bearer ${tokens[1]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Posts data
        expect(response.body.data.count).toBe(2);
        expect(response.body.data.rows).toHaveLength(1);
    });


    test('get empty posts list', async () => {

        const response = await request(app)
            .get(`/api/post/${users[2].id}`)
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Posts data
        expect(response.body.data.count).toBe(0);
        expect(response.body.data.rows).toEqual([]);
    });


    test('not get user posts without token', async () => {

        const response = await request(app)
            .get(`/api/post/${users[0].id}`);

        // HTTP response
        expect(response.status).toBe(401);
    });


    // GET /api/posts

    test('get posts from friends', async () => {

        // Create friendships
        const firstFriendship = await Friends.create({
            userId: users[0].id,
            user2Id: users[1].id
        });

        const secondFriendship = await Friends.create({
            userId: users[2].id,
            user2Id: users[0].id
        });

        friendIds.push(firstFriendship.id, secondFriendship.id);

        // Create posts
        const firstPost = await Post.create({
            text: 'First friend post',
            userId: users[1].id
        });

        const secondPost = await Post.create({
            text: 'Second friend post',
            userId: users[2].id
        });

        const ownPost = await Post.create({
            text: 'My own post',
            userId: users[0].id
        });

        postIds.push(firstPost.id, secondPost.id, ownPost.id);

        const response = await request(app)
            .get('/api/post')
            .set('Authorization', `Bearer ${tokens[0]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Posts data
        expect(response.body.data.count).toBe(2);
        expect(response.body.data.rows).toHaveLength(2);

        const returnedIds = response.body.data.rows.map(post => post.id);

        expect(returnedIds).toContain(firstPost.id);
        expect(returnedIds).toContain(secondPost.id);

        // Business logic
        expect(returnedIds).not.toContain(ownPost.id);

        response.body.data.rows.forEach(post => {
            expect([users[1].id, users[2].id]).toContain(post.userId);
        });
    });


    test('get empty friends feed', async () => {

        const response = await request(app)
            .get('/api/post')
            .set('Authorization', `Bearer ${tokens[2]}`);

        // HTTP response
        expect(response.status).toBe(200);

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('data');

        // Posts data
        expect(response.body.data.count).toBe(0);
        expect(response.body.data.rows).toEqual([]);
    });


    test('not get friends feed without token', async () => {

        const response = await request(app)
            .get('/api/post');

        // HTTP response
        expect(response.status).toBe(401);
    });

});