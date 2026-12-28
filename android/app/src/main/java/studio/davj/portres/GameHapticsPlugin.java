package studio.davj.portres;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

/**
 * The game's vibration. A short vibration without a stated use counts as "touch feedback" for Android, and phones where that is switched off
 * (keyboard clicks and so on) play nothing at all; so this one says that it belongs to a game. The game has its own switch in Settings.
 */
@CapacitorPlugin(name = "GameHaptics")
public class GameHapticsPlugin extends Plugin {

    private Vibrator vibrator;

    @Override
    @SuppressWarnings("deprecation")
    public void load() {
        Context context = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager manager = (VibratorManager) context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            vibrator = manager == null ? null : manager.getDefaultVibrator();
        } else {
            vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
        }
    }

    /** times: milliseconds of silence and vibration in turn, beginning with silence. strengths: 0 to 255 for each of them. */
    @PluginMethod
    @SuppressWarnings("deprecation")
    public void play(PluginCall call) {
        JSArray times = call.getArray("times");
        JSArray strengths = call.getArray("strengths");
        if (vibrator == null || times == null || strengths == null || times.length() == 0 || times.length() != strengths.length()) {
            call.reject("nothing to play");
            return;
        }
        long[] t = new long[times.length()];
        int[] s = new int[times.length()];
        try {
            for (int i = 0; i < t.length; i++) {
                t[i] = Math.max(0L, times.getLong(i));
                s[i] = Math.max(0, Math.min(255, strengths.getInt(i)));
            }
        } catch (JSONException e) {
            call.reject("numbers only");
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                vibrator.vibrate(VibrationEffect.createWaveform(t, s, -1), VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA));
            } else {
                AudioAttributes game = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).build();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(t, s, -1), game);
                } else {
                    vibrator.vibrate(t, -1, game);
                }
            }
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("the phone refused: " + e.getMessage());
        }
    }

    /** What the phone says about vibration, for the test report. */
    @PluginMethod
    public void info(PluginCall call) {
        JSObject out = new JSObject();
        out.put("motor", vibrator != null && vibrator.hasVibrator());
        out.put("strengths", vibrator != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && vibrator.hasAmplitudeControl());
        out.put("touch", setting(Settings.System.HAPTIC_FEEDBACK_ENABLED));
        out.put("all", setting("vibrate_on"));
        out.put("media", setting("media_vibration_intensity"));
        PowerManager power = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        out.put("saver", power != null && power.isPowerSaveMode());
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        out.put("ringer", audio == null ? -1 : audio.getRingerMode());
        call.resolve(out);
    }

    private String setting(String name) {
        try {
            String v = Settings.System.getString(getContext().getContentResolver(), name);
            return v == null ? "?" : v;
        } catch (RuntimeException e) {
            return "?";
        }
    }
}
