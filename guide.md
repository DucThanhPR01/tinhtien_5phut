Ready for review
Select text to add comments on the plan
Kế hoạch: Web app chia tiền ăn uống (1 file HTML)
Bối cảnh
Nhóm đi ăn, một số người đã trả tiền, số khác chưa. App tính mỗi người phải trả thêm / được nhận lại bao nhiêu, chia đều tổng chi cho mọi người, và gợi ý ai chuyển cho ai.

Quyết định đã chốt với người dùng:

Hiển thị cả số dư từng người và danh sách chuyển khoản.
Làm tròn đến 1.000đ.
Không lưu dữ liệu (reload là mất).
Mỗi người nhập 1 tổng số tiền đã trả (0 nếu chưa trả).
File cần tạo
c:\Users\HT\Desktop\My Project\index.html — duy nhất 1 file, chứa HTML + CSS + JS thuần, không thư viện, mở trực tiếp bằng trình duyệt (double-click).
Giao diện (tiếng Việt, responsive cho điện thoại)
Tiêu đề: "Chia tiền ăn uống".
Danh sách người (mặc định 3 dòng trống): mỗi dòng gồm
ô Tên (text)
ô Đã trả (number, đơn vị đ, mặc định 0; hiển thị gợi ý định dạng 100.000)
nút ✕ xoá dòng
Nút "+ Thêm người", nút "Tính tiền", nút "Làm lại" (xoá hết).
Khu kết quả:
Tổng chi, số người, mỗi người phải chịu (đã làm tròn).
Bảng: Tên | Đã trả | Chênh lệch → màu xanh "Nhận lại X đ", màu đỏ "Cần trả X đ", xám "Đã đủ".
Danh sách chuyển khoản: "Bình → An: 200.000đ".
Logic tính (JS)
Đọc các dòng; bỏ dòng không có tên; tên trống nhưng có tiền → báo lỗi. Số âm/không hợp lệ → báo lỗi. Cần ≥ 2 người và tổng > 0.
total = Σ paid; n = số người.
Chia đều + làm tròn 1.000đ: base = Math.floor(total / n / 1000) * 1000; remainder = total - base * n (luôn < n·1000). Phần lẻ dồn vào người đã trả nhiều nhất (người đó gánh thêm phần lẻ nhỏ, không ai phải chuyển số lẻ). → share[i] = base (+ remainder cho người trả nhiều nhất). Như vậy Σ share = total, mọi khoản chuyển đều chẵn nghìn nếu số đã trả nhập chẵn nghìn.
balance[i] = paid[i] - share[i] (dương = nhận lại, âm = cần trả).
Danh sách chuyển khoản (tham lam): tách debtors (balance<0) và creditors (balance>0), sắp xếp giảm dần theo độ lớn; dùng 2 con trỏ, mỗi bước chuyển min(|nợ|, có), giảm hai bên, bên nào về 0 thì sang người tiếp theo. Cho số giao dịch ≤ n−1.
Định dạng tiền: n.toLocaleString('vi-VN') + 'đ'.
Ví dụ kiểm tra tay
An 600.000, Bình 0, Chi 0 → mỗi người 200.000; An +400.000; Bình → An 200.000; Chi → An 200.000.
An 1.000.000, Bình 0, Chi 0 → base 333.000, lẻ 1.000 dồn cho An (334.000); An +666.000; Bình → An 333.000; Chi → An 333.000.
An 300.000, Bình 300.000, Chi 0 → mỗi người 200.000; Chi → An 100.000, Chi → Bình 100.000.
Mọi người trả đều nhau → "Không ai cần chuyển tiền".
Kiểm tra
Mở index.html bằng Chrome/Edge, nhập 3 ví dụ trên, đối chiếu kết quả.
Thử trường hợp lỗi: 1 người, tổng = 0, số âm, dòng trống.
Thu nhỏ cửa sổ / chế độ mobile của DevTools để kiểm tra giao diện điện thoại.