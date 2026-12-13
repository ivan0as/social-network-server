const request = require('supertest')
const app = require('../app')
const { User, Messages, Dialogs } = require('../models/models')

describe('Messages tests', () => {

    let users = []
    let tokens = []

    const testUsers = [
        {
            login: 'messages_test_1',
            password: '123456',
            name: 'Messages User 1'
        },
        {
            login: 'messages_test_2',
            password: '123456',
            name: 'Messages User 2'
        }
    ]

    // Create users and get tokens
    beforeAll(async () => {
        for (const user of testUsers) {

            // Registration
            const registration = await request(app)
                .post('/api/user/registration')
                .field('login', user.login)
                .field('password', user.password)
                .field('name', user.name)
                .attach('img', 'tests/test.jpg')

            expect(registration.status).toBe(200)

            // Login
            const login = await request(app)
                .post('/api/user/login')
                .send({
                    login: user.login,
                    password: user.password
                })

            expect(login.status).toBe(200)

            users.push(login.body.data.user)
            tokens.push(login.body.data.token)
        }
    })


    // Remove test data
    afterAll(async () => {

        const userIds = users.map(user => user.id)

        await Messages.destroy({
            where: {
                [require('sequelize').Op.or]: [
                    { userId: userIds },
                    { user2Id: userIds }
                ]
            },
            force: true
        })

        await Dialogs.destroy({
            where: {
                [require('sequelize').Op.or]: [
                    { userId: userIds },
                    { user2Id: userIds }
                ]
            },
            force: true
        })

        await User.destroy({
            where: {
                id: userIds
            },
            force: true
        })
    })


    // CREATE MESSAGE
    test('Should create a message and automatically create a dialog', async () => {

        const response = await request(app)
            .post(`/api/messages/${users[1].id}`)
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                text: 'Hello! This is a test message.'
            })

        // HTTP response
        expect(response.status).toBe(200)

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK')
        expect(response.body).toHaveProperty('data')

        // Message data
        expect(response.body.data).toHaveProperty('id')
        expect(response.body.data).toHaveProperty('text', 'Hello! This is a test message.')
        expect(response.body.data).toHaveProperty('userId', users[0].id)
        expect(response.body.data).toHaveProperty('user2Id', users[1].id)

        // Dialog creation
        const dialog = await Dialogs.findOne({
            where: {
                userId: users[0].id,
                user2Id: users[1].id
            }
        })

        expect(dialog).not.toBeNull()

        // Message association
        expect(response.body.data.dialogId).toBe(dialog.id)
    })


    // GET MESSAGES
    test('Should get messages from both users in a dialog', async () => {

        // Send message from user 1 to user 2
        await request(app)
            .post(`/api/messages/${users[1].id}`)
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                text: 'Message from user 1'
            })

        // Send message from user 2 to user 1
        await request(app)
            .post(`/api/messages/${users[0].id}`)
            .set('Authorization', `Bearer ${tokens[1]}`)
            .send({
                text: 'Message from user 2'
            })

        const response = await request(app)
            .get(`/api/messages/${users[1].id}`)
            .set('Authorization', `Bearer ${tokens[0]}`)

        // HTTP response
        expect(response.status).toBe(200)

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK')
        expect(response.body).toHaveProperty('data')
        expect(Array.isArray(response.body.data)).toBe(true)

        // Conversation data
        const messages = response.body.data

        expect(messages.length).toBeGreaterThanOrEqual(2)

        // Messages from both directions
        expect(messages.some(message =>
            message.text === 'Message from user 1'
        )).toBe(true)

        expect(messages.some(message =>
            message.text === 'Message from user 2'
        )).toBe(true)

        // Participants
        messages.forEach(message => {
            expect([
                users[0].id,
                users[1].id
            ]).toContain(message.userId)

            expect([
                users[0].id,
                users[1].id
            ]).toContain(message.user2Id)
        })

        // Sorting: newest messages first
        for (let i = 0; i < messages.length - 1; i++) {
            expect(
                new Date(messages[i].createdAt).getTime()
            ).toBeGreaterThanOrEqual(
                new Date(messages[i + 1].createdAt).getTime()
            )
        }
    })


    // VALIDATION
    test('Should reject empty messages and unauthorized requests', async () => {

        // Empty message
        const emptyMessage = await request(app)
            .post(`/api/messages/${users[1].id}`)
            .set('Authorization', `Bearer ${tokens[0]}`)
            .send({
                text: ''
            })

        expect(emptyMessage.status).toBe(400)

        // Request without token
        const noToken = await request(app)
            .get(`/api/messages/${users[1].id}`)

        expect(noToken.status).toBe(401)

        // Request with invalid token
        const invalidToken = await request(app)
            .get(`/api/messages/${users[1].id}`)
            .set('Authorization', 'Bearer invalid_token')

        expect(invalidToken.status).toBe(401)
    })

})