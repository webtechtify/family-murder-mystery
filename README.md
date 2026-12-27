# Family murder mystery

A party game for 3 to 14 people. An admin screen, shared to a TV, tells the story and puts people under pressure. Each player's phone shows only their secret role. One of them is the killer.

## Put it online

1. In this repository open **Settings**, then **Pages**.
2. Under **Build and deployment** choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
3. After a minute or two the page shows your link.

## Play

There are two links:

- **Admin:** your page address with `admin.html` on the end. Keep this one to yourself.
- **Players:** the link and QR code shown on the admin screen.

1. Open the admin link on your phone, press **Open the main screen**, mirror the phone to the TV and turn it sideways.
2. Players scan the QR code or tap the link you share, type a name and wait for their role.
3. Press **Start the mystery** and move the story along. Keep the page open. It doesn't show who the killer is until the end, so the person running it can play.
4. To play as well, press **I'm playing too**, ideally on a second device. On the same phone it opens in a new tab: stop sharing to the TV before you look at your role.

## How it works

There is no server to run. The master phone keeps the game, and devices talk through free public MQTT relays listed in `net.js`. Messages are encrypted with a key made from the game code. Names are stored only on players' own phones, not in this repository.

Third-party code in `vendor/`: [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).

# Would you rather

A funny voting game for grown-ups, 2 to 40 people, in the `would-you-rather/` folder. It works the same way as the mystery.

- **Main screen:** your page address with `would-you-rather/admin.html` on the end. Share it to the TV.
- **Voters:** scan the QR code on the main screen, or tap the link you share.

Everyone picks a side on their phone. When all the votes are in, or the time runs out, the TV shows the split and who picked what. The awards at the end name the weirdest person in the room.

To add or change questions, edit `would-you-rather/questions.js`.

# Brain teasers

Trick questions with four answers and one minute each, in the `brain-teasers/` folder. It works the same way as the other two.

- **Main screen:** your page address with `brain-teasers/admin.html` on the end. Share it to the TV.
- **Players:** scan the QR code on the main screen, or tap the link you share.

To add or change questions, edit `brain-teasers/questions.js`.
