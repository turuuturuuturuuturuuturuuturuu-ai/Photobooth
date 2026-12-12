# Photobooth

Дижитал бүтээгдэхүүний дэлгүүр: Noir (/noir), Lace (/lace), болзооны 3D урилга (/invite), онлайн photobooth (/photobooth).

Vercel тохиргоо:
- PAYWALL=demo — туршилтын төлбөр
- BLOB_READ_WRITE_TOKEN — Noir урилгын зураг хадгалах (Vercel Blob, public)
- QPay гэрээ хийсний дараа: QPAY_USERNAME, QPAY_PASSWORD, QPAY_INVOICE_CODE
- Үнэ: PRICE_NOIR_MNT (39000), PRICE_LACE_MNT (29000), PRICE_MNT (3000)
- SIGN_SECRET — жинхэнэ төлбөр асаахдаа урт санамсаргүй утга тавина (урилгын гарын үсгийн нууц)
- SITE_HOST — заавал биш: QPay callback-д ашиглах домэйн (жишээ нь photobuheeg.vercel.app)

Төлбөр: нэхэмжлэх бүр нэг бүтээгдэхүүн, нэг урилгатай холбогдоно (`bind`). Нэг төлбөрөөр өөр урилга, өөр бүтээгдэхүүнд гарын үсэг авах боломжгүй.
