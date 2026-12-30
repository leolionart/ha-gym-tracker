# Changelog

## 1.9.7 - 2026-12-30

- Sửa minh họa bài **Lat Pulldown** (`lat_pulldown`):
  - Trước đó dùng nhầm ảnh từ `lats/cable-lat-pulldown-full-range-of-motion.gif` (tư thế **đứng** trong khung cáp kéo chéo hai tay nắm rời từ trên xuống hai bên hông, không phải ngồi kéo thanh đòn).
  - Thay bằng bộ minh họa **3D giải phẫu nền trắng tô đỏ nhóm cơ** từ `ExerciseGymGifsDB@v1.1.0` (`lats/cable-pulldown-pro-lat-bar.gif`) — đúng tư thế **ngồi máy kéo xô, hai tay cầm thanh đòn cong rộng kéo từ trên xuống trước ngực/vai**:
    - `icons/lat_pulldown.webp`: `128×128` tight-cropped từ khung hình 0 (`2.1 KB`).
    - `anim/lat_pulldown.webp`: `360×360` animated WebP, `12` khung hình, `loop=0` (`96.0 KB`).
- Giữ nguyên cấu trúc `150/150` file WebP khớp `media/index.json`, `0` SVG fallback.

## 1.9.6 - 2026-12-27

- Bỏ hoàn toàn đồng hồ đếm thời gian nghỉ sau khi ghi set (trước đây tự hiện pill "Đang nghỉ" trong 15 phút trên header và màn hình ghi bài, kèm `setInterval` mỗi giây, action `stop-rest`, và `localStorage` `gym-tracker-rest`). Phù hợp luồng ghi chép sau khi kết thúc toàn bộ buổi tập.
- Thêm phản hồi gọn nhẹ `"Đã ghi ..."` (tự ẩn sau 2,5 giây) ngay dưới nút ghi set khi lưu thành công (cho cả bài tạ và cardio) mà không bật đồng hồ nghỉ.
- Cập nhật `README.md` bỏ dòng mô tả đồng hồ nghỉ giữa set.

## 1.9.5 - 2026-12-27

- Thêm bài tập chuẩn **Dumbbell Sumo Squat** (`dumbbell_sumo_squat`, nhóm `legs`, bước `2`, mức khởi điểm `35 kg`) — nâng tổng số bài tập chuẩn từ **74 → 75 bài** (nhóm chân `legs`: **18 bài**, khớp quy ước bước `2` của các bài tạ đơn chân như `goblet_squat`).
- Bổ sung bộ minh họa **3D giải phẫu nền trắng tô đỏ nhóm cơ** chuẩn v1.9.x từ `ExerciseGymGifsDB@v1.1.0` (`150/150` file WebP: `75` icon `128×128` tight-cropped + `75` hình động `360×360` lặp vô hạn `loop=0`, `0` SVG fallback):
  - `dumbbell_sumo_squat`: icon `1.8 KB` (`128×128` tight-cropped từ khung hình 0 đứng chân rộng giữ tạ đơn giữa hai chân) và anim `84.5 KB` (`360×360`, `12` khung hình, `loop=0`) từ `glutes/dumbbell-plyo-squat.gif` (asset gốc trong `ExerciseGymGifsDB@v1.1.0` đặt tên nhầm *plyo* cho động tác *plie/sumo squat* tạ đơn chân rộng không bật nhảy).
- Bổ sung từ khóa tìm kiếm tiếng Việt (`sumo squat`, `dumbbell sumo`, `squat ta don duoi hang`, `chan rong`) và đồng bộ `figures.js`, `media/index.js`, `media/index.json`.

## 1.9.4 - 2026-12-25

- Thêm bài tập chuẩn **Plank** (`plank`, nhóm `core`, bước `1`, mức khởi điểm `0 kg`) — nâng tổng số bài tập chuẩn từ **73 → 74 bài** (nhóm bụng `core`: **9 bài**, giữ trong `core` để không làm lệch `cardio_minutes`).
  - Lưu ý ghi nhận: `store.py` hiện chỉ cho `cardio` dùng `minutes`, nên bài `plank` được ghi bằng `weight=0` và `reps=<giây>` (ví dụ `0 kg × 120` = 120 giây / 2 phút, volume = `0 kg`).
- Bổ sung bộ minh họa **3D giải phẫu nền trắng tô đỏ nhóm cơ** chuẩn v1.9.x từ `ExerciseGymGifsDB@v1.1.0` (`148/148` file WebP: `74` icon `128×128` tight-cropped + `74` hình động `360×360` lặp vô hạn `loop=0`, `0` SVG fallback):
  - `plank`: icon `1.6 KB` (`128×128` tight-cropped) và anim `46.1 KB` (`360×360`, `12` khung hình pulsing đỏ nhóm cơ bụng isometric theo nhịp `abs/weighted-front-plank.gif`) dựng từ khung hình 0 plank cẳng tay không tạ của `abs/front-plank-with-twist.gif` (do `ExerciseGymGifsDB@v1.1.0` chưa có file riêng cho front plank không tạ).
- Bổ sung từ khóa tìm kiếm tiếng Việt (`plank cang tay giu bung core isometric`) và đồng bộ `figures.js`, `media/index.js`, `media/index.json`.

## 1.9.3 - 2026-12-25

- Thêm 3 bài tập chuẩn mới — nâng tổng số bài tập chuẩn từ **70 → 73 bài** (nhóm chân `legs`: **17 bài**, nhóm bụng `core`: **8 bài**):
  - **Dumbbell Thruster** (`dumbbell_thruster`, nhóm `legs`, bước `2 kg`, mức khởi điểm `25 kg`) — squat rồi đẩy tạ qua đầu.
  - **Plank Pull-Through** (`plank_pull_through`, nhóm `core`, bước `1 kg`, mức khởi điểm `0 kg`) — plank chuyển/kéo tạ qua hai bên.
  - **Burpee** (`burpee`, nhóm `legs`, bước `2 kg`, mức khởi điểm `0 kg`) — nhảy ra, nhảy vô, bật nhảy lên (hỗ trợ nhập `weight=0` + `reps` giống `Jump Squat`).
- Bổ sung bộ minh họa **3D giải phẫu nền trắng tô đỏ nhóm cơ** chuẩn v1.9.x từ `ExerciseGymGifsDB@v1.1.0` (`146/146` file WebP: `73` icon `128×128` tight-cropped + `73` hình động `360×360` lặp vô hạn `loop=0`, `0` SVG fallback):
  - `dumbbell_thruster`: từ `delts/kettlebell-thruster.gif` (icon `2.8 KB` tư thế squat giữ tạ, anim `107.3 KB` / `18` khung hình).
  - `plank_pull_through`: từ `upper-back/kettlebell-alternating-renegade-row.gif` (asset 3D gần nhất do `ExerciseGymGifsDB@v1.1.0` chưa có mục riêng cho plank pull-through; icon `2.9 KB`, anim `130.5 KB` / `12` khung hình).
  - `burpee`: từ `cardio/burpee.gif` (icon `1.3 KB` tư thế bật nhảy, anim `130.3 KB` / `30` khung hình).
- Bổ sung từ khóa tìm kiếm tiếng Việt cho cả 3 bài (`thruster squat day ta qua dau`, `plank pull through plank truon chuyen ta`, `burpee nhay ra nhay vo nhay len`) và đồng bộ `figures.js`, `media/index.js`, `media/index.json`.

## 1.9.2 - 2026-12-23

- Thêm minh họa và khai báo chuẩn cho bài **Dumbbell Around the World** (`dumbbell_around_the_world`, nhóm `shoulders`, bước `1 kg`, mức khởi điểm `8 kg`) — nâng tổng số bài tập chuẩn lên **70 bài** (nhóm vai: **9 bài**).
- Tạo icon tĩnh tight-cropped **`128×128` WebP** (`1.7 KB`, tư thế dang rộng hai tay đặc trưng) và hình động **`360×360` WebP** (`96.7 KB`, 18 khung hình vòng tròn rộng trên đầu) từ `ExerciseGymGifsDB@v1.1.0` (`delts/dumbbell-standing-around-world.gif`), đồng bộ phong cách giải phẫu 3D nền trắng tô đỏ nhóm cơ v1.9.x.
- Tự động khớp media và từ khóa tìm kiếm tiếng Việt (`vai vòng cung`, `xoay vai vòng tròn`, `around the world`) theo cả `id` và `slug(name)` để bài đã tạo live (`2796f98cb31b40a596cdd4b872a58b95`, giống `Jump Squat`) không bị trùng lặp và giữ nguyên 100% lịch sử set đã ghi.

## 1.9.1 - 2026-12-21

- Thêm bài **Bent-Over Dumbbell Row** (`bent_over_dumbbell_row`, nhóm `back`, bước `2 kg`, mức khởi điểm `24 kg` theo chuẩn `exercises.json`) — nâng tổng số bài tập lên **69 bài** (nhóm lưng: **12 bài**).
- Sửa lỗi ảnh icon (`128×128` WebP) và hình động (`360×360` WebP) của **`dumbbell_row` (One-Arm Dumbbell Row)**: trước đó bị gán nhầm minh họa 2 tay cúi người (`dumbbell-bent-over-row`). Nay đã chuyển bộ ảnh 2 tay cúi người sang **`bent_over_dumbbell_row`** và thay bằng minh họa chuẩn 1 tay tì ghế kéo tạ đơn (`dumbbell-one-arm-bent-over-row`) từ `ExerciseGymGifsDB`, giữ nguyên phong cách giải phẫu 3D tô đỏ nhóm cơ đồng bộ v1.9.0.
- Bổ sung từ khóa tìm kiếm tiếng Việt cho cả hai bài (`one arm row kéo tạ đơn một tay tì ghế`, `bent over row kéo tạ đơn hai tay cúi người chổng mông`).

## 1.9.0 - 2026-12-20

- Giản lược danh mục từ **122 → 68 bài tập** sát với các máy và bài phổ biến tại phòng gym Việt Nam (ngực 10, lưng 11, vai 8, tay 10, chân 15, bụng 7, cardio 7), giữ nguyên 100% các bài đã có lịch sử tập.
- Bỏ **3 bài có ảnh chụp không đồng bộ phong cách** (`Máy chèo thuyền`, `Xe đạp ngả lưng`, `Đẩy xe tạ (Sled)`) cùng `Bơi` và các bài trùng lặp/hiếm gặp — nay **68/68 bài tập (100%)** dùng chung một bộ minh họa giải phẫu 3D nền trắng tô đỏ nhóm cơ sắc nét.
- Dung lượng media giảm từ `9.9 MB` xuống **`5.7 MB`** (`68` icon + `68` animation WebP); `figures.js` cũng được dọn gọn các entry thừa.

## 1.8.0 - 2026-12-20

- Bổ sung **icon tĩnh (`128×128` WebP, tổng `~210 KB`) và hình động riêng (`360×360` WebP, tổng `~9.7 MB`)** cho toàn bộ **122/122 bài tập** (gồm 121 bài có sẵn + bài `Jump Squat` mới đưa vào `exercises.json`), lưu cục bộ trong `www/media/` nên tải tức thì trong LAN/offline.
- Phân biệt rõ ràng từng biến thể từng bị dùng chung hình cũ (đặc biệt nhóm squat: `Hack Squat` đệm trượt nghiêng, `Smith Machine Squat` khung ray thẳng, `Front Squat` đòn trước ngực, `Squat` tự do, `Goblet Squat` ôm tạ đơn, `Jump Squat` bật nhảy).
- Bài tập tự thêm có tên trùng slug (ví dụ `Jump Squat` đã tạo sẵn trong lịch sử) tự động khớp icon + hình động riêng mà không mất dữ liệu cũ; các bài custom lạ vẫn fallback về SVG `figures.js` (cũng đã tách riêng hình `hack_squat`, `smith_squat`, `front_squat`, `jump_squat`).
- Hỗ trợ thêm từ khóa tìm kiếm tiếng Việt cho các biến thể squat và walking lunge (`đệm trượt nghiêng`, `khung ray thẳng đứng`, `squat nhảy`, `bước chùng chân`).
- Nguồn ảnh/animation: 119 bài giải phẫu có tô đỏ nhóm cơ từ ExerciseGymGifsDB và 3 bài máy/thực địa (`Rowing Machine`, `Recumbent Bike`, `Sled Push`) từ `free-exercise-db` (Unlicense).

## 1.7.0 - 2026-12-18

- Thêm 89 bài tập có sẵn (tổng 121): ngực, lưng, vai, tay, chân, bụng và cardio, gồm các bài phổ biến nhất như Overhead Press, Pec Deck, Incline Dumbbell Curl, Lying Leg Curl, Barbell Lunge. Bài mới tự xuất hiện sau khi khởi động lại Home Assistant; có thể ẩn nếu không dùng.
- Hình minh họa chuyển động 2D tự vẽ cho **mọi** bài: người que nhìn nghiêng cùng dụng cụ (tạ đòn, tạ đơn, cáp, ghế, máy), nền trong suốt, dùng màu của theme Home Assistant, chạy bằng SVG nên rất nhẹ (một file `www/figures.js`, không còn ảnh). Mỗi động tác là hai tư thế tính từ góc khớp (xương giữ nguyên độ dài khi chuyển động); khuỷu tay chỉ gập về phía trước và đầu gối chỉ gập ra sau, có test kiểm tra từng khung hình. Thay cho bản WebP mượn từ Open Exercise Figures (nền xám, lệch phong cách).
- Danh sách bài có sẵn chuyển từ `const.py` sang `exercises.json` và được đọc lại mỗi lần khởi tạo: thêm bài chỉ cần chép file rồi **Tải lại** tích hợp, không cần khởi động lại Home Assistant. Hình thu nhỏ trong danh sách dùng cùng bộ hình.
- Thêm bài Standing Cable Chest Press (đứng nắm hai tay cáp đẩy ra trước, khuỷu co); hình Pec Deck vẽ đúng động tác khép hai tay từ hai bên về trước ngực. Ô tìm kiếm hiểu thêm từ khoá tiếng Việt (ví dụ "đẩy cáp", "ép ngực", "bướm") qua `ALIASES` trong card.
- Danh sách bài tập xếp theo mức hay tập: bài tập nhiều buổi nhất lên đầu (bằng nhau thì bài tập gần đây hơn lên trước), bài chưa tập giữ thứ tự cũ. Mỗi ô hiện mức tạ × số reps lần gần nhất; chọn bài là tự điền lại đúng mức tạ và reps đó.
- Nâng các mức chọn nhanh: reps 8 / 10 / 12 / 15 / 20 / 25 (mặc định 12), nút tạ nhanh chạy từ −1 đến +3 bước (trước đó −2 đến +2), và mức tạ khởi điểm của các bài có sẵn tăng khoảng 50–60%. Bài chưa có set nào được cập nhật mức khởi điểm mới khi tải lại; bài đã có lịch sử giữ nguyên, thẻ lấy mức tạ gần nhất của bạn.
- `tests/` kiểm tra danh sách bài hợp lệ và mọi bài đều có hình.

## 1.6.1 - 2026-12-17

- Drawer dùng nền kính của theme (`--ha-dialog-surface-background`, `--ha-dialog-surface-backdrop-filter`); không có theme thì giữ nền đặc như cũ.

## 1.6.0

- Tùy chọn `tab: log|stats` để mỗi phần là một view riêng, dùng chung thanh tab của dashboard

## 1.5.2

- Thu gọn biểu đồ Ngủ và HRV cho cân với thẻ bên cạnh; vòng nước không còn chấm thừa khi 0%

## 1.5.1

- Sửa mục Hôm nay: nêu đúng yếu tố liên quan đến chỉ số bất thường
- Các thẻ thống kê và lịch sử cao bằng nhau, biểu đồ tự giãn lấp phần trống

## 1.5.0

- Mỗi chỉ số một kiểu biểu đồ: cột có mục tiêu, miền, giấc ngủ theo giai đoạn, đường xu hướng, vùng mức thường, khoảng nhịp tim, vòng nước, lịch chuyên cần, chấm tương quan.
- Mục "Hôm nay" nhận xét từng chỉ số và các yếu tố có thể liên quan.
- So sánh ảnh hưởng của giấc ngủ, nước, vận động và tập tạ.

## 1.4.1

- Bỏ phần ghi nước và bữa ăn: dữ liệu sức khỏe được ghi trong app Sức khỏe trên điện thoại, card chỉ hiển thị.
- Card không còn lỗi khi gặp nhóm bài chưa biết.
- Tab Nhập liệu chỉ còn chọn bài và ghi set; xem lại các buổi ở tab Thống kê.
- Ghi set và xem chi tiết từng ngày mở trong drawer (bên phải trên máy tính, từ dưới lên trên điện thoại).

## 1.4.0

- Tách hai tab Nhập liệu và Thống kê.
- Thống kê sức khỏe theo ngày, đối chiếu với ngày tập, xem chi tiết từng ngày.
- Ghi nước uống và bữa ăn.

## 1.3.1

- Sửa card chỉ cần tải lại trang, không cần khởi động lại.
- Thêm `scripts/release.sh`.

## 1.3.0

- Bản phát hành đầu tiên: ghi set tạ và cardio, hình minh họa từng bài, tìm bài, lịch sử, đồng hồ nghỉ.
