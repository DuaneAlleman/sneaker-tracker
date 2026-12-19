# Sneaker Tracker

A lightweight, self-hosted Docker web app for tracking your sneaker collection, purchase details, spending insights, and photos. Built with Node.js, Express, and plain HTML/CSS/JS—no external database required.

## Features

- **Collection Tracking:** Log **Brand**, **Model**, **Size**, **Cost**, **Where Purchased**, and **When Purchased** (optional).
- **Autocomplete Suggestions:** Brand and store fields automatically suggest entries you've already logged.
- **Photo Capture & Upload:** Take a photo directly from your mobile camera or upload an image from desktop.
- **KPI Dashboard:** Live summary cards for **Total Pairs**, **Total Cost**, **Top Brand**, and **Top Model**.
- **CSV Export:** Download your entire collection as `sneakers.csv` with one click.
- **Light / Dark Mode:** Toggle between dark and light themes (saved in your browser).
- **Privacy-First Storage:** All collection data and uploaded images live in `/app/data` (ignored by Git so personal data never gets committed).

## Quick Start (Docker Compose)

    git clone [https://github.com/DuaneAlleman/sneaker-tracker.git](https://github.com/DuaneAlleman/sneaker-tracker.git)
    cd sneaker-tracker
    docker compose up -d --build

Open your browser to `http://localhost:8096` (or replace `localhost` with your server's IP address).

## Unraid / Custom Volume Mapping

| Host Path | Container Path | Description |
| :--- | :--- | :--- |
| `/mnt/user/appdata/sneaker-tracker/data` | `/app/data` | Stores `sneakers.json` and uploaded photos |

| Host Port | Container Port | Description |
| :--- | :--- | :--- |
| `8096` | `8096` | Web UI |

## API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/sneakers` | List all sneakers and calculated KPIs |
| `POST` | `/api/sneakers` | Add a new sneaker (supports `multipart/form-data` photo upload) |
| `PUT` | `/api/sneakers/:id` | Update an existing sneaker |
| `DELETE` | `/api/sneakers/:id` | Delete a sneaker and remove its uploaded photo |
| `GET` | `/api/export` | Export collection as CSV |

## Updating & Version Tracking

    git pull origin main
    docker compose up -d --build

## License

MIT — feel free to fork, modify, and self-host.
