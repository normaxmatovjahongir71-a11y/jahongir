/**
 * Telegram AI Image Generator Bot
 * Node.js 18+
 * Pollinations API
 */


require("dotenv").config();

const TelegramBot = require("node-telegram-bot-api");


// ===============================
// CONFIG
// ===============================

const TOKEN = process.env.BOT_TOKEN;

if (!TOKEN) {
    console.error("❌ BOT_TOKEN topilmadi. .env faylni tekshiring.");
    process.exit(1);
}


// ===============================
// IPv4 FORCE CONFIG
// ===============================

const requestConfig = {
    agentOptions: {
        family: 4
    }
};


// ===============================
// TELEGRAM BOT
// ===============================

const bot = new TelegramBot(
    TOKEN,
    {
        polling: {
            interval: 300,
            autoStart: true
        },
        request: requestConfig
    }
);


// ===============================
// MEMORY STORAGE
// ===============================

const cooldowns = new Map();

const COOLDOWN_TIME = 15000;


// ===============================
// HELPERS
// ===============================


function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}



function buildImageUrl(prompt) {

    const seed = Math.floor(
        Math.random() * 999999999
    );


    return (
        "https://image.pollinations.ai/prompt/" +
        encodeURIComponent(prompt)
        +
        `?width=1024`
        +
        `&height=1024`
        +
        `&seed=${seed}`
        +
        `&nologo=true`
        +
        `&enhance=true`
    );
}



async function generateImageBuffer(prompt, retries = 3) {


    let lastError;


    for (let attempt = 1; attempt <= retries; attempt++) {


        try {


            const url = buildImageUrl(prompt);


            console.log(
                `🖼 Rasm so'rovi ${attempt}/${retries}:`,
                url
            );


            const response = await fetch(url);


            if (!response.ok) {
                throw new Error(
                    `Pollinations HTTP ${response.status}`
                );
            }


            const arrayBuffer =
                await response.arrayBuffer();


            return Buffer.from(arrayBuffer);



        } catch (error) {


            lastError = error;


            console.error(
                `❌ Rasm yaratishda xato (${attempt}/${retries}):`,
                error.message
            );


            if (attempt < retries) {

                await sleep(
                    3000 * attempt
                );

            }

        }

    }


    throw lastError;
}



function checkCooldown(userId) {


    const now = Date.now();


    const last =
        cooldowns.get(userId);


    if (last) {


        const diff =
            now - last;


        if (diff < COOLDOWN_TIME) {


            return {
                allowed: false,
                remaining:
                    Math.ceil(
                        (COOLDOWN_TIME - diff) / 1000
                    )
            };

        }

    }


    cooldowns.set(
        userId,
        now
    );


    return {
        allowed: true
    };

}



async function handlePrompt(msg, prompt) {


    const chatId = msg.chat.id;

    const userId = msg.from.id;



    const cooldown =
        checkCooldown(userId);



    if (!cooldown.allowed) {


        return bot.sendMessage(
            chatId,
            `⏳ Biroz kuting. ${cooldown.remaining} soniyadan keyin yana rasm yaratishingiz mumkin.`
        );

    }



    if (!prompt || prompt.trim().length === 0) {


        return bot.sendMessage(
            chatId,
            "❌ Rasm uchun tavsif yozing.\n\nMisol:\n/img futuristic city at night"
        );

    }



    try {


        await bot.sendMessage(
            chatId,
            "🎨 Rasm tayyorlanmoqda, biroz kuting..."
        );


        const imageBuffer =
            await generateImageBuffer(
                prompt,
                3
            );


        await bot.sendPhoto(
            chatId,
            imageBuffer,
            {
                caption:
                    `✅ Tayyor!\n\n📝 Prompt:\n${prompt}`
            }
        );


    } catch(error) {


        console.error(
            "FINAL ERROR:",
            error
        );


        await bot.sendMessage(
            chatId,
            "❌ Rasm yaratishda xatolik yuz berdi. Keyinroq urinib ko‘ring."
        );

    }

}



// ===============================
// COMMANDS
// ===============================


bot.onText(
    /^\/start$/,
    async (msg)=>{


        await bot.sendMessage(
            msg.chat.id,
            `
👋 Salom!

Men AI yordamida rasm yaratadigan botman.

Buyruqlar:

/img <matn> - rasm yaratish
/help - yordam

Misol:

/img futuristic robot in cyberpunk city
            `
        );

    }
);



bot.onText(
    /^\/help$/,
    async(msg)=>{


        await bot.sendMessage(
            msg.chat.id,
            `
📌 Yordam

Rasm yaratish uchun:

/img sizning g'oyangiz


Masalan:

/img beautiful mountain landscape


Oddiy matn yuborsangiz ham rasm yarataman.
            `
        );

    }
);



bot.onText(
    /^\/img (.+)$/s,
    async(msg,match)=>{


        const prompt =
            match[1];


        await handlePrompt(
            msg,
            prompt
        );

    }
);



// ===============================
// SIMPLE TEXT HANDLER
// ===============================


bot.on(
    "message",
    async(msg)=>{


        if (!msg.text)
            return;


        if (
            msg.text.startsWith("/")
        )
            return;


        await handlePrompt(
            msg,
            msg.text
        );

    }
);



// ===============================
// ERROR HANDLING
// ===============================


bot.on(
    "polling_error",
    (error)=>{


        console.error(
            "Telegram polling error:",
            error.message
        );


    }
);



bot.on(
    "error",
    error=>{


        console.error(
            "Telegram error:",
            error
        );


    }
);



process.on(
    "unhandledRejection",
    error=>{


        console.error(
            "Unhandled Promise Rejection:",
            error
        );


    }
);



process.on(
    "uncaughtException",
    error=>{


        console.error(
            "Uncaught Exception:",
            error
        );


    }
);



// ===============================
// START LOG
// ===============================


console.log(
    "🤖 Telegram AI Image Bot ishga tushdi..."
);