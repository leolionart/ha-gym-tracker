# Gym Tracker cho Home Assistant

Ghi và xem lại buổi tập Gym ngay trên dashboard: chọn bài, chỉnh mức tạ và reps, lưu từng set.

- Hơn 120 bài có sẵn (các bài phổ biến ở gym: tạ đòn, tạ đơn, cable, máy, tạ thân mình), gồm cả cardio (phút, km). Tự thêm hoặc ẩn bài.
- Mọi bài đều có hình người que 2D chuyển động, nền trong suốt, theo màu của theme, ngay trong màn hình ghi set.
- Tìm bài theo tên (gõ không dấu cũng được).
- Buổi gần nhất, lịch sử, biểu đồ và kỷ lục từng bài.
- Đồng hồ nghỉ giữa set, bấm vào để dừng.
- Dữ liệu lưu trong Home Assistant, không cần dịch vụ ngoài.

## Cài đặt qua HACS

1. HACS → menu ⋮ → **Custom repositories** → thêm `https://github.com/leolionart/ha-gym-tracker`, loại **Integration**.
2. Tải **Gym Tracker**, rồi khởi động lại Home Assistant.
3. Cài đặt → Thiết bị & dịch vụ → Thêm tích hợp → **Gym Tracker**.
4. Tạo view kiểu *Panel* với một card (card tự đăng ký, không cần khai báo resource):

```yaml
type: custom:gym-tracker-card
title: Gym   # tùy chọn
```

Card dùng màu và bo góc của theme đang chọn.

Mặc định card tự có hai tab. Muốn dùng tab của Home Assistant (ví dụ theme đặt tab ở đáy màn hình),
tạo hai view *Panel* và ghim mỗi card vào một phần:

```yaml
type: custom:gym-tracker-card
tab: log     # view thứ nhất: nhập liệu
```

```yaml
type: custom:gym-tracker-card
tab: stats   # view thứ hai: thống kê
```

## Thống kê sức khỏe

Card chỉ đọc dữ liệu sức khỏe; nước, cân nặng, giấc ngủ… được ghi trong app Sức khỏe trên điện thoại.

Tab **Thống kê** đọc thống kê dài hạn của recorder. Card tự nhận các sensor HealthKit của app
Home Assistant trên iPhone nếu chỉ có một máy gửi `*_health_steps`; nếu không, khai báo:

```yaml
type: custom:gym-tracker-card
health:
  steps: sensor.my_phone_health_steps
  active_energy: sensor.my_phone_active_energy
  sleep: sensor.my_phone_sleep_duration        # phút
  weight: sensor.my_phone_weight
  resting_heart_rate: sensor.my_phone_resting_heart_rate
  hrv: sensor.my_phone_heart_rate_variability
  water: sensor.my_phone_water                 # ml
```

Mục tiêu mặc định là ngủ 7 giờ, uống 2500 ml, đi 8000 bước; đổi bằng:

```yaml
goals:
  sleep: 7
  water: 2500
  steps: 8000
```

Các so sánh là tương quan trên dữ liệu của bạn, không phải kết luận y khoa.

## Dữ liệu

- Lưu tại `/config/.storage/gym_tracker`, nằm trong bản backup của Home Assistant.
- Dùng chung cho mọi tài khoản (không tách theo người).
- `sensor.gym_last_workout`: ngày tập gần nhất, kèm thuộc tính `sets`, `volume_kg`, `top_weight_kg`, `cardio_minutes`, `cardio_km`.
- Service `gym_tracker.log_set`: `exercise` cùng `weight`, `reps` (tạ) hoặc `minutes`, `distance` (cardio).

## Phát triển

Sửa trên máy rồi chạy:

```bash
scripts/release.sh "mô tả thay đổi"
```

Script kiểm tra cú pháp, tăng số patch trong `manifest.json`, chép lên `/config` qua SSH
(`HA_HOST`, mặc định `root@homeassistant.local`), commit, push và tạo GitHub Release cùng số version.

- Chỉ sửa card (`www/`): tải lại trang là thấy.
- Sửa file Python: phải khởi động lại Home Assistant; script sẽ báo khi cần.
- Bài có sẵn nằm trong `exercises.json`, được đọc lại mỗi lần tích hợp khởi tạo, nên thêm bài
  **không cần khởi động lại**: chép file lên `/config` rồi vào
  Cài đặt → Thiết bị & dịch vụ → Gym Tracker → ⋮ → **Tải lại**. Thẻ đang mở tự cập nhật.
- Bài mới chỉ được thêm vào dữ liệu nếu chưa có bài trùng id hoặc trùng tên; bài đã có không bị sửa
  (riêng mức tạ khởi điểm của bài chưa có set nào được cập nhật theo `exercises.json`).
- Hình người que tự vẽ nằm trong `www/figures.js`: mỗi động tác (`MOTIONS`) là hai tư thế (góc khớp) hoặc một
  hàm theo pha; `MAP` gán id bài tập vào động tác. Bài tự thêm dùng động tác mặc định của nhóm cơ. Thêm hình:
  thêm động tác vào `MOTIONS` rồi gán id trong `MAP` (chỉ cần tải lại trang).
- Kiểm tra tính nhất quán: `python3 -m unittest discover tests` (phần kiểm tra hình cần `node`).
