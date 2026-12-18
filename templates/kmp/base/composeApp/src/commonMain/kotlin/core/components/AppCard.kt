package core.components

import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import core.theme.AppSizes

@Composable
fun AppCard(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(AppSizes.cardRadius),
        color = MaterialTheme.colorScheme.surface,
        tonalElevation = 0.dp,
    ) {
        androidx.compose.foundation.layout.Column(
            modifier = Modifier.padding(AppSizes.cardPadding),
        ) {
            content()
        }
    }
}
