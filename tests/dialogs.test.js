const request = require('supertest')
const app = require('../app')

const { User, Dialogs, Messages } = require('../models/models')

let users = []
let tokens = []
let dialogs = []
let messages = []

describe('Dialogs API', () => {

    // ==============================
    // SETUP
    // ==============================

    beforeAll(async () => {

        const testUsers = [
            {
                login: 'dialogs_test_user1',
                password: 'password123',
                name: 'Dialogs Test User 1'
            },
            {
                login: 'dialogs_test_user2',
                password: 'password123',
                name: 'Dialogs Test User 2'
            },
            {
                login: 'dialogs_test_user3',
                password: 'password123',
                name: 'Dialogs Test User 3'
            }
        ]

        // Register and login users
        for (const user of testUsers) {

            const registration = await request(app)
                .post('/api/user/registration')
                .field('login', user.login)
                .field('password', user.password)
                .field('name', user.name)
                .attach('img', 'tests/test.jpg')
            

            expect(registration.status).toBe(200)

            const login = await request(app)
                .post('/api/user/login')
                .send({
                    login: user.login,
                    password: user.password
                })

            expect(login.status).toBe(200)

            tokens.push(login.body.data.token)
            users.push(login.body.data.user)
        }

        // Create dialogs
        const dialog1 = await Dialogs.create({
            userId: users[0].id,
            user2Id: users[1].id
        })

        const dialog2 = await Dialogs.create({
            userId: users[2].id,
            user2Id: users[0].id
        })

        const dialog3 = await Dialogs.create({
            userId: users[1].id,
            user2Id: users[2].id
        })

        dialogs.push(dialog1, dialog2, dialog3)

        // Create messages
        const message1 = await Messages.create({
            text: 'First message',
            dialogId: dialog1.id,
            userId: users[0].id,
            user2Id: users[1].id
        })

        const message2 = await Messages.create({
            text: 'Last message',
            dialogId: dialog1.id,
            userId: users[1].id,
            user2Id: users[0].id
        })

        messages.push(message1, message2)
    })


    // ==============================
    // GET ALL DIALOGS
    // ==============================

    test('Should get all dialogs of the authenticated user', async () => {

        const response = await request(app)
            .get('/api/dialogs')
            .set('Authorization', `Bearer ${tokens[0]}`)

        // HTTP response
        expect(response.status).toBe(200)

        // Response structure
        expect(response.body).toHaveProperty('status', 'OK')
        expect(Array.isArray(response.body.data)).toBe(true)

        // Business logic
        expect(response.body.data).toHaveLength(2)

        const dialog = response.body.data.find(
            item => item.id === dialogs[0].id
        )

        expect(dialog).toBeDefined()

        // Users
        expect(dialog.user.id).toBe(users[0].id)
        expect(dialog.user2.id).toBe(users[1].id)

        // Last message
        expect(dialog.messages).toHaveLength(1)
        expect(dialog.messages[0].text).toBe('Last message')
    })


    test('Should reject requests without or with invalid token', async () => {

        // Without token
        const response1 = await request(app)
            .get('/api/dialogs')

        // HTTP response
        expect(response1.status).toBe(401)

        // Invalid token
        const response2 = await request(app)
            .get('/api/dialogs')
            .set('Authorization', 'Bearer invalid_token')

        // HTTP response
        expect(response2.status).toBe(401)
    })


    // ==============================
    // CLEANUP
    // ==============================

    afterAll(async () => {

        // Delete messages
        await Messages.destroy({
            where: {
                id: messages.map(message => message.id)
            }
        })

        // Delete dialogs
        await Dialogs.destroy({
            where: {
                id: dialogs.map(dialog => dialog.id)
            }
        })

        // Delete users
        await User.destroy({
            where: {
                id: users.map(user => user.id)
            },
            force: true
        })
    })

})