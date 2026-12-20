# Shelly Network Watchdog

A native JavaScript watchdog for a Shelly Plus Plug S (Generation 2). It turns the
plug on at startup and checks Wi-Fi, the local gateway, and internet connectivity.

## Behavior

1. The relay starts enabled.
2. After 30 seconds, it checks:
   - Shelly Wi-Fi status and DHCP address
   - Reachability of the local gateway
   - Reachability of `8.8.8.8`
3. If a check fails, the script waits 15 minutes and retries once.
4. If the second check also fails, the relay is disabled for 15 seconds.
5. The relay is enabled again, followed by a 15-minute monitoring delay.

## Gateway address

The script reads the DHCP-assigned IP address through `Wifi.GetStatus` and derives
the gateway URL for a `/24` subnet by changing the final IPv4 octet to `1`.

For example, `192.0.2.123` produces the assumed gateway `192.0.2.1`.
Replace these documentation-only addresses with those used on your network.
Shelly's local RPC API does not expose the DHCP-assigned gateway address directly
in the tested firmware.

## Installation

On a Shelly Plus device:

1. Open `http://<Shelly-IP>/` in a browser.
2. Open **Scripts**.
3. Create a script named `Network Watchdog`.
4. Paste the contents of `shelly-network-watchdog.js`.
5. Enable **Run on startup**.
6. Start the script.

The script can also be installed through the local RPC API:

```powershell
$hostName = "192.0.2.123" # Replace with your Shelly's IP address.
$code = Get-Content -Raw .\shelly-network-watchdog.js

$create = Invoke-RestMethod `
  -Method Post `
  -Uri "http://$hostName/rpc/Script.Create" `
  -ContentType "application/json" `
  -Body (@{name="Network Watchdog"} | ConvertTo-Json)

$body = @{
  id = $create.id
  code = $code
} | ConvertTo-Json -Compress -Depth 5

Invoke-RestMethod `
  -Method Post `
  -Uri "http://$hostName/rpc/Script.PutCode" `
  -ContentType "application/json" `
  -Body $body

$configBody = @{
  id = $create.id
  config = @{
    name = "Network Watchdog"
    enable = $true
  }
} | ConvertTo-Json -Compress -Depth 5

Invoke-RestMethod `
  -Method Post `
  -Uri "http://$hostName/rpc/Script.SetConfig" `
  -ContentType "application/json" `
  -Body $configBody
```

## Internet check

The internet check sends an HTTP request to `http://8.8.8.8/`. This avoids ICMP
ping, which is not available through Shelly's script RPC in the tested firmware.

The gateway and internet endpoints must respond to plain HTTP with a status code
to be considered reachable. Firewalls or restrictive networks may need an
appropriate local URL or proxy behavior.
