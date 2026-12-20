let INITIAL_DELAY_MS = 30000;
let RETRY_DELAY_MS = 900000;
let OUTPUT_OFF_MS = 15000;
let INTERNET_URL = "http://8.8.8.8/";
let failedOnce = false;

function setOutput(on) {
  Shelly.call("Switch.Set", { id: 0, on: on });
}

function scheduleCheck(delayMs, callback) {
  Timer.set(delayMs, false, callback, null);
}

function checkWifi(callback) {
  Shelly.call("Wifi.GetStatus", {}, function (res, errorCode) {
    callback(!errorCode && res && res.status === "got ip" && res.sta_ip);
  });
}

function getGatewayUrl(callback) {
  Shelly.call("Wifi.GetStatus", {}, function (res, errorCode) {
    if (errorCode || !res || !res.sta_ip) {
      callback(null);
      return;
    }

    let octets = res.sta_ip.split(".");
    if (octets.length !== 4) {
      callback(null);
      return;
    }

    callback("http://" + octets[0] + "." + octets[1] + "." + octets[2] + ".1/");
  });
}

function checkHttp(url, callback) {
  Shelly.call("HTTP.GET", { url: url, timeout: 3000 }, function (res, errorCode) {
    callback(!errorCode && res && typeof res.code === "number" && res.code > 0);
  });
}

function handleFailure() {
  if (!failedOnce) {
    failedOnce = true;
    print("Network check failed; retrying in 15 minutes");
    scheduleCheck(RETRY_DELAY_MS, runCheck);
    return;
  }

  print("Network check failed twice; turning output off for 15 seconds");
  setOutput(false);
  failedOnce = false;
  scheduleCheck(OUTPUT_OFF_MS, function () {
    setOutput(true);
    print("Output restored; monitoring resumes after 15 minutes");
    scheduleCheck(RETRY_DELAY_MS, runCheck);
  });
}

function runCheck() {
  checkWifi(function (wifiOk) {
    if (!wifiOk) {
      handleFailure();
      return;
    }

    getGatewayUrl(function (gatewayUrl) {
      if (!gatewayUrl) {
        handleFailure();
        return;
      }

      checkHttp(gatewayUrl, function (gatewayOk) {
        if (!gatewayOk) {
          handleFailure();
          return;
        }

        checkHttp(INTERNET_URL, function (internetOk) {
          if (!internetOk) {
            handleFailure();
            return;
          }

          failedOnce = false;
          print("Network check passed; output remains on");
          scheduleCheck(RETRY_DELAY_MS, runCheck);
        });
      });
    });
  });
}

setOutput(true);
print("Network watchdog started; output on");
scheduleCheck(INITIAL_DELAY_MS, runCheck);
