<p align="center">
  <a href="https://gleisbuch.de/en/"><img src="images/banner.webp" alt="Gleisbuch. Just ride." width="100%"></a>
</p>

<p align="center">
  <b>The autopilot for trains, buses and ferries, for Träwelling on Android.</b><br>
  It recognises your train, bus or ferry, checks you in and finds your exit.
</p>

<p align="center">
  <a href="https://gleisbuch.de/en/"><b>Website</b></a> ·
  <a href="https://gleisbuch.de/"><b>Deutsch</b></a> ·
  <a href="https://github.com/axon05/gleisbuch/issues/new/choose"><b>Feedback</b></a> ·
  <a href="https://gleisbuch.de/en/privacy/"><b>Privacy</b></a>
</p>

<p align="center"><i>Coming soon to Google Play.</i></p>

<br>

## Hold the button. Look out of the window.

<img src="images/app.webp" alt="Three screens: the start page of the autopilot, three departures compared by probability, and the feed" width="100%">

- **It works out your train, bus or ferry.** Your movement is compared with the departures nearby, and you see live how likely each one is.
- **It checks you in** on Träwelling once it is sure. From version 0.2.3 they are as visible as you set by default there; before that they are public. You can change or delete each one.
- **It stays with you** when you change, and follows the timetable when there is no reception.
- **It notices your exit** and shows travel time, distance and points.
- **It only asks** when it cannot decide.

## Everything else on board

- Check in yourself, with departures, stops and platforms
- Your ride live: next stop, delay and speed
- Feed, likes, notifications and profiles from Träwelling
- Four home screen widgets and a live notification
- Designs for every taste, light and dark

## Your ways are yours

No Gleisbuch server, no ads, no trackers. Your phone evaluates the ride itself. While an autopilot ride is running, location is also used when the app is closed; a notification shows this the whole time, and you can stop it at any moment. The [privacy policy](https://gleisbuch.de/en/privacy/) has the details.

## Good to know

You need Android 10 or newer and a free [Träwelling](https://traewelling.de) account. Timetables cover Germany. The autopilot can be wrong, so check your rides.

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/axon05/gleisbuch/issues/new/choose) or use the [feedback page](https://gleisbuch.de/en/feedback/). German and English are both welcome.

<details>
<summary><b>About this repository</b></summary>
<br>

This is the home of the website and of public feedback. The source code of the app is in [gleisbuch-app](https://github.com/axon05/gleisbuch-app) (GPL-3.0).

| Folder | Content |
|---|---|
| `website/` | The website: plain HTML, CSS and JavaScript, no external requests |
| `images/` | Pictures for this page |

```bash
python3 website/build.py                            # build into website/public
python3 -m http.server -d website/public 8000       # look at it on localhost:8000
```

</details>

---

Thanks to **@Robbe** for testing the autopilot and for the feedback.

© Felix Beckmann. The app is open source under the GPL-3.0; for this website all rights are reserved, except for third-party material listed under [licences and data sources](https://gleisbuch.de/en/licenses/). Gleisbuch is an independent project and is not run by Träwelling or Deutsche Bahn. Made with Pride. 🏳️‍🌈
