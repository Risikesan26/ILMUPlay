package com.ilmuplay.go;

import static org.junit.Assert.assertTrue;

import android.os.SystemClock;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class FlightLaunchTest {
    @Test
    public void opensTitleAndStartsFlight() throws InterruptedException {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            assertTrue("The title and Take flight button load in the native WebView",
                awaitScript(scenario, "Boolean(document.querySelector('.take-flight'))"));
            assertTrue("Take flight opens the native game canvas",
                awaitScript(scenario, "(() => { const button = document.querySelector('.flight-home:not(.ipg-hidden) .take-flight'); if (button) button.click(); return Boolean(document.querySelector('.ipg-console:not(.ipg-hidden) canvas')); })()"));
        }
    }

    private boolean awaitScript(ActivityScenario<MainActivity> scenario, String script) throws InterruptedException {
        long deadline = SystemClock.uptimeMillis() + 30_000;
        do {
            CountDownLatch response = new CountDownLatch(1);
            AtomicReference<String> value = new AtomicReference<>();
            scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(script, result -> {
                value.set(result);
                response.countDown();
            }));
            if (response.await(2, TimeUnit.SECONDS) && "true".equals(value.get())) return true;
            SystemClock.sleep(200);
        } while (SystemClock.uptimeMillis() < deadline);
        return false;
    }
}
