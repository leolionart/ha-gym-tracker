# Gym Tracker cho Home Assistant

Ghi và xem lại buổi tập Gym ngay trên dashboard: chọn bài, chỉnh mức tạ và reps, lưu từng set.

- Hơn 30 bài có sẵn kèm hình minh họa, gồm cả cardio (phút, km). Tự thêm hoặc ẩn bài.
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
- Bài có sẵn mới được tự thêm vào dữ liệu khi khởi động.
- Hình minh họa nằm trong `POSES` của `www/gym-tracker-card.js`.
