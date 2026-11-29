const { Messages, User, Dialogs } = require('../models/models')
const ApiError = require('../error/ApiError')
const giveUserId = require('../middleware/giveUserIdMiddleware')
const { Op } = require("sequelize")
const status = require('../middleware/statusMiddleware')

class MessagesController {

    async getAll(req, res, next) {
        try {
            const userId = giveUserId(req)
            const { id } = req.params
            
            const messages = await Messages.findAll({
                include: [
                    {
                        model: User,
                        as: 'user'
                    },
                    {
                        model: User,
                        as: 'user2'
                    },
                ],
                where: {
                    [Op.or]: [
                        { userId, user2Id: id },
                        { userId: id, user2Id: userId }
                    ]
                },
                order: [['createdAt', 'DESC']]
            })

            const response = status(messages)
            return res.json(response)
        } catch (e) {
            next(ApiError.badRequest(e.message))
        }
    }

    async create(req, res, next) {
        try {
            const { text } = req.body
            const { id } = req.params

            const userId = giveUserId(req)

            // userId отправитель, user2Id получатель

            let img
            let fileName = null
            if (req.files) {
                img = req.files.img
                fileName = uuid.v4() + ".jpg"
                img.mv(path.resolve(__dirname, '..', 'static', fileName))
            }

            if (!text && !img) {
                return next(ApiError.badRequest('Нельзя создать пустое сообщение'))
            }

            let dialog = await Dialogs.findOne({where: {
                [Op.or]: [
                    { userId, user2Id: id },
                    { userId: id, user2Id: userId }
                ]
            }})

            const user2Id = id

            if (!dialog) {
                dialog = await Dialogs.create({userId, user2Id})
            }


            const messages = await Messages.create({ userId, user2Id, text, img: fileName, dialogId: dialog.id })

            const response = status(messages)
            return res.json(response)
        } catch (e) {
            next(ApiError.badRequest(e.message))
        }
    }

    
}

module.exports = new MessagesController()