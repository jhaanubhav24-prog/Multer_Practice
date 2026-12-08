# HTTP Multipart Upload: Raw Bytes se Multer tak

## 1. Sabse Important Rule

```text
File = binary bytes
Extension = OS-level filename hint
MIME type = data ke format ka HTTP label
```

Internet par `.jpg`, `.mp4`, ya `.txt` koi body bytes nahi bhejte. Filesystem/OS
filename `.jpg`/`.txt` use karta hai, lekin HTTP body mein **bytes** jaate hain.

Example:

```text
photo.jpg ka disk par naam: photo.jpg
HTTP Content-Type:        image/jpeg
```

Extension aur MIME type connected hain, but same cheez nahi hain.

| File extension | MIME type | Broad meaning |
|---|---|---|
| `.txt` | `text/plain` | plain text |
| `.html` | `text/html` | HTML document |
| `.jpg`, `.jpeg` | `image/jpeg` | JPEG image |
| `.png` | `image/png` | PNG image |
| `.mp4` | `video/mp4` | MP4 video |
| `.json` | `application/json` | structured JSON |
| `.pdf` | `application/pdf` | PDF document |

> `MIME` ka full form **Multipurpose Internet Mail Extensions** hai. Modern
> usage mein isse **media type** bhi bolte hain.

---

## 2. Pehle Raw Bytes Hote Hain

Kisi file ko upload karne se pehle woh memory ya disk par bytes ki chain hoti hai.
Ye bytes use case ke hisaab se patterns/rules follow karte hain.

```text
JPEG ke bytes: FF D8 FF ... FF D9
PNG ke bytes:  89 50 4E 47 0D 0A 1A 0A ...
PDF ke bytes:  25 50 44 46 ("%PDF")
Plain text:    UTF-8/ASCII bytes
```

Ye bas examples hain. Binary format ko sirf first few bytes se 100% verify
karna hamesha possible nahi hota. Real security ke liye:

- trusted magic-byte/file-signature libraries use karo
- image/PDF ko properly decode/parse karo
- extension ko authority mat mano
- server par size, count, aur allowlist check karo

### ASCII aur UTF-8 ka concept

Jo text HTTP header mein hota hai, jaise `Content-Type: image/png`, usko UTF-8
ya ASCII rules se encode kiya gaya hota hai. English header characters normally
1 byte each lete hain.

```text
'C'  -> 67  -> 01000011
'o'  -> 111 -> 01101111
```

Binary body ko “automatically character” bana kar decode nahi karte. Application
pehle MIME/body format dekhti hai:

```text
application/json  -> JSON text decode -> JSON.parse()
text/plain         -> text encoding decode
image/png          -> raw bytes -> image parser
application/pdf    -> raw bytes -> PDF parser
```

---

## 3. Physical/Network Level: 0 aur 1 kaise bytes bane

```text
Application
    |
    v
HTTP Request bytes
    |
    v
TCP stream
    |
    v
IP packets
    |
    v
Ethernet/Wi-Fi frames
    |
    v
NIC electrical/radio signals
    |
    v
Receiver NIC -> OS -> Node.js
```

NIC ka kam HTTP text ko samajhna nahi hai. NIC physical/network framing aur
frame delivery handle karta hai. OS+TCP/HTTP stack bytes ko decode aur assemble
karte hain.

### Ethernet mein clock/synchronization

Ethernet frame ke beginning mein sender:

```text
Preamble (7 bytes: 10101010...)
Start Frame Delimiter (1 byte: 10101011)
Destination MAC
Source MAC
Ethernet payload
Frame Check Sequence
```

Receiver NIC preamble ke clock transitions se sender ki clock ko recover karta
hai aur bit timing ko match karta hai. Start Frame Delimiter ke baad hardware
bytes/frame boundaries identify karta hai.

### Wi-Fi

Wi-Fi Ethernet ki tarah simple 8-bit byte stream nahi bhejta. Radio modulation,
physical headers, and link-level frames use karta hai. Preamble/training fields
still synchronization ke liye hain, but exact details Ethernet se alag hoti hain.

### TCP aur missing packets

NIC aur TCP ka different job hai:

```text
NIC/FCS  -> physical frame mein corruption detect
TCP      -> packet loss/ordering/duplicate handle
```

Ethernet frame corruption par NIC CRC check fail hone se frame drop kar sakta
hai. TCP missing data detect karta hai aur retransmission request karta hai.

> MTU `1500 bytes` Ethernet ki common limit hai, lekin IP/TCP headers ki wajah se
> application payload isse kam hota hai. Jumbo frames aur other transport
> network-specific cases MTU ko change kar sakte hain.

---

## 4. HTTP Request ka structure

Normal upload HTTP multipart request hoti hai:

```text
POST /upload HTTP/1.1
Host: localhost
Content-Type: multipart/form-data; boundary=abc123

--abc123
Content-Disposition: form-data; name="title"

My photo
--abc123
Content-Disposition: form-data; name="photo"; filename="x.jpg"
Content-Type: image/jpeg

[photo ke actual raw binary bytes]
--abc123--
```

Boundary header ke form-data sections ko separate karta hai.

```text
TCP stream
  |
  +-- HTTP headers
  +-- blank line (\r\n\r\n)
  +-- multipart body
```

`HTTP headers` text-based metadata hain:

```text
Content-Type
Content-Length
Content-Disposition
```

Multipart parser `\r\n` aur random boundary se parts identify karta hai. Body ke
raw bytes ko boundary se pehle ya baad text mein convert karne ki zarurat nahi
hoti.

---

## 5. MIME type kis point par decide hota hai

MIME type client request se flow karta hai:

```text
File browser/disk
    |
    | OS/JS client extension+signature se guess
    v
Request multipart part:
  filename="myphoto.png"
  Content-Type: image/png
    |
    v
Server Express/Multer
    |
    v
req.file.mimetype
```

Browser extension badalne se automatically MIME may change.

Examples:

```text
file.txt ka bytes .jpg name par -> browser may send image/jpeg
danger.txt ka bytes .png name par -> browser may send image/png
```

Kyunki filename se client MIME guess karta hai, ye **server trust ke liye safe
proof nahi** hai.

### Extension badalne ka result

```text
Pehli file:
photo.jpg
bytes = JPEG

Rename:
photo.txt
bytes = abhi bhi JPEG
```

Server ko aata hai:

- filename: `photo.txt`
- request MIME: `text/plain` or guessed based on client/OS
- actual bytes: JPEG

Isliye:

```text
Extension change = filename/change in client guess
Actual bytes      = change nahi hoti
MIME mismatch     = possible, aur security issue
```

Browser download par server `Content-Type: text/plain` bhej de to browser JPEG
body ko text/download ke liye handle kar sakta hai.

---

## 6. Multer ka actual sequence

Multer multipart body ko inspect karta hai aur parts ko files ke hisaab se route
karta hai.

```text
1. Express receives HTTP request
        |
2. middleware runs: upload.single("photo")
        |
3. multer identifies multipart boundary
        |
4. each part ki headers padhta hai
        |
        | filename="x.jpg"
        | Content-Type: image/jpeg
        v
5. diskStorage/memoryStorage decides destination
        |
6. file object banata hai
```

Typical `req.file`:

```js
{
  fieldname: 'photo',
  originalname: 'x.jpg',
  encoding: '7bit',
  mimetype: 'image/jpeg',
  destination: 'uploads/',
  filename: 'abcd.jpg',
  path: 'uploads/abcd.jpg',
  size: 12542
}
```

Important:

- `originalname`: client ne bheja hua filename
- `mimetype`: multipart part ka client header se aaya MIME
- `size`: stored bytes ki length
- `filename`: diskStorage ne jo naam diya

Multer khud automatically raw file content ka exact MIME verify nahi karta.

---

## 7. Multer mein storage aur security

### `diskStorage`

```js
import multer from 'multer';

const storage = multer.diskStorage({
  destination: 'uploads',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });
```

### FileFilter

`fileFilter` mein check `file.mimetype` par kar sakte hain, but it is untrusted
client metadata.

```js
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png'];

    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only JPEG/PNG allowed'));
    }

    cb(null, true);
  }
});
```

Better server-side validation:

```js
if (file.size > 5 * 1024 * 1024) {
  reject;
}

if (!allowedMimeTypes.includes(file.mimetype)) {
  reject;
}

// Actual file signature + decode/parse bhi check karo
```

Binary format verification ke liye common packages use kiye ja sakte hain:

- `file-type`: file signature se detect
- `sharp`: image decode aur resize/metadata
- PDF virus/malware scanner for untrusted documents

---

## 8. Full sequence: browser se server

```text
User selects photo.jpg
        |
        v
Browser reads file bytes
        |
        v
Browser creates multipart/form-data
        |
        +-- filename="photo.jpg"
        +-- Content-Type: image/jpeg
        +-- raw JPEG bytes
        v
TCP + IP sends bytes
        |
        v
NIC/OS receives physical frames
        |
        v
TCP reconstructs HTTP byte stream
        |
        v
Node HTTP parser sees headers
        |
        v
multipart boundary-based parser
        |
        v
Multer reads part headers and body
        |
        v
multer diskStorage/memoryStorage
        |
        v
req.file {
  originalname,
  mimetype,
  size,
  filename,
  path
}
```

---

## 9. MIME vs response type

Response ke liye server `Content-Type` set karta hai:

```js
res.setHeader('Content-Type', 'image/png');
res.send(pngBuffer);
```

Browser/receiver ko batata hai:

```text
Body raw bytes ko image/png format mein interpret karo
```

Request aur response dono same MIME concept use karte hain:

```text
Upload:
multipart/form-data
  -> individual part: image/jpeg

Download:
Content-Type: application/pdf
  -> PDF byte response
```

---

## 10. Final learning summary

```text
[Raw bytes]
     |
     | boundary/HTTP metadata
     v
[Headers: Content-Type]
     |
     | software interpretation hint
     v
[MIME type]
     |
     | image/jpeg / video/mp4 / application/json
     v
[Browser/Server parser]
     |
     v
[Image decoder / JSON parser / text decoder]
```

Sabse important:

1. Wire par pehle bytes/packets/signals hote hain.
2. HTTP/MIME body ke format ke bare mein hint deta hai.
3. `.jpg` OS/filename extension hai.
4. `image/jpeg` HTTP MIME media type hai.
5. Request ka `mimetype` client-provided/guessed metadata hai, final security proof nahi.
6. Server ko raw bytes ko validate/parse karna chahiye.
