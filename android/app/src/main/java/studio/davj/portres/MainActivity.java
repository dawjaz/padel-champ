package studio.davj.portres;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GameHapticsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
