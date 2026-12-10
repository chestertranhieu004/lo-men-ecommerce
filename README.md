# Lò Men: cửa hàng gốm Bát Tràng
**Demo:** https://chestertranhieu004.github.io/lo-men-ecommerce/

Website bán gốm thủ công: danh sách sản phẩm có bộ lọc, trang chi tiết, giỏ hàng, mã giảm giá, wishlist, thanh toán nhiều bước, theo dõi đơn hàng và trang quản lý đơn cho người bán. Giao diện theo phong cách mẫu e-commerce nội thất (nền trắng, vàng làm màu nhấn, nút đen, font Montserrat).

**Stack:** React 19 · TypeScript · Vite · React Router 7 · TanStack Query v5 · Zustand · React Hook Form + Zod

## Chạy dự án

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + build production
```

Không cần backend: `src/api/client.ts` là REST API giả lập (có độ trễ mạng, lỗi 404/409/422) lưu dữ liệu vào `localStorage`. Muốn nối API thật chỉ cần thay các hàm trong file này bằng `fetch`. Nút **Restore demo data** ở chân trang khôi phục dữ liệu mẫu.

## Tính năng

| Trang | Nội dung |
|---|---|
| Shop `/` | Thanh bên “Advanced search”: danh mục (đếm theo bộ lọc), thanh trượt khoảng giá, màu men, còn hàng, đang giảm giá. Sắp xếp dạng pill (Relevant, Popular, Newest, giá). Thẻ sản phẩm có badge -30% / New và nút yêu thích. Tìm kiếm không dấu |
| Chi tiết `/p/:slug` | Ảnh thu nhỏ theo màu men, giá gốc gạch ngang, đánh giá sao, tồn kho/thời gian giao/SKU, chọn màu, số lượng, thêm vào giỏ, chia sẻ, tab Mô tả / Thông số / Đánh giá |
| Giỏ hàng `/cart` | Bảng sản phẩm, sửa số lượng, xoá, mã giảm giá (`LOMEN10`, `BATTRANG20`), tiến độ tới mức miễn phí giao hàng |
| Wishlist `/wishlist` | Sản phẩm đã thả tim (Zustand, lưu localStorage) |
| Thanh toán `/checkout` | Accordion 3 bước (thông tin, địa chỉ, thanh toán), mỗi bước validate trước khi sang bước sau. Thanh toán COD / chuyển khoản / thẻ (kiểm tra Luhn, hạn MM/YY, CVV; thẻ demo `4242 4242 4242 4242`). Server kiểm tra tồn kho lần cuối (409) |
| Đơn của tôi `/orders` | Lọc theo trạng thái, chi tiết đơn với tiến trình Placed → Packed → On the way → Delivered, huỷ đơn khi chưa đóng gói (trả hàng về kho) |
| Shop desk `/desk` | Góc nhìn người bán: mọi đơn hàng, tìm theo mã/tên/SĐT, chuyển trạng thái từng bước, danh sách sắp hết hàng |

## Cấu trúc

```
src/
  api/          types, catalog (dữ liệu mẫu, men, phí ship), db (localStorage), client (mock REST)
  hooks/        queries.ts: TanStack Query (query keys, mutations, invalidate tồn kho), useDebounced
  store/        Zustand: cart (giỏ hàng, persist), ui (toast)
  components/   Layout, Vessel (vẽ sản phẩm bằng SVG), Summary, bits
  pages/        Shop, Product, Cart, Checkout, Orders, OrderDetail, Desk, NotFound
```

## Ghi chú kỹ thuật

- **Global state tách đôi:** giỏ hàng (state phía client) nằm trong Zustand và chỉ lưu `productId + men + số lượng`; giá và tồn kho (state phía server) luôn lấy qua TanStack Query, nên khi giá đổi hay hàng hết thì giỏ hiển thị đúng ngay.
- Toàn bộ bộ lọc nằm trên URL (`?q=&cat=&glaze=&min=&max=&stock=&sort=&page=`): chia sẻ link, nút Back đều giữ nguyên bộ lọc. `keepPreviousData` giữ kết quả cũ khi đổi trang, không nháy trắng.
- Hình sản phẩm không dùng ảnh: `Vessel.tsx` vẽ từng món từ một nửa biên dạng (đối xứng, làm mượt Catmull-Rom), phủ màu men, hoạ tiết (viền, sóng, chấm, lá, rạn, men chảy) và chân đế mộc. Đổi men là đổi hình.
- Thông tin người nhận được nhớ lại cho lần thanh toán sau.
- Responsive tới mobile (bộ lọc thành ngăn kéo), focus bàn phím rõ ràng, tôn trọng `prefers-reduced-motion`. Font Bricolage Grotesque có đủ dấu tiếng Việt.
